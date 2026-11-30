// Reads a project and returns its design system as data: tokens, components,
// their props and variants (from the TypeScript types), states, hard-coded
// values, relations and usage. Nothing here renders; the viewer does that.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { walk } from "./config.mjs";

const CODE_EXT = /\.(tsx|jsx|ts|js)$/;
const COMPONENT_EXT = /\.(tsx|jsx)$/;
const SKIP_FILE = /\.(test|spec|stories|story|d)\.[jt]sx?$|\.gen\./;

const rel = (root, f) => path.relative(root, f).split(path.sep).join("/");

/* ─────────────────────────── Tokens ─────────────────────────── */

const NAMESPACES = [
	["color", "color"],
	["font", "font"],
	["text", "text"],
	["font-weight", "font-weight"],
	["leading", "leading"],
	["tracking", "tracking"],
	["radius", "radius"],
	["shadow", "shadow"],
	["inset-shadow", "shadow"],
	["drop-shadow", "shadow"],
	["spacing", "spacing"],
	["breakpoint", "breakpoint"],
	["container", "container"],
	["ease", "motion"],
	["animate", "motion"],
	["duration", "motion"],
	["blur", "effect"],
];

function classify(name, value) {
	// --text-xl--line-height style sub-tokens belong to their parent.
	for (const [prefix, kind] of NAMESPACES.sort((a, b) => b[0].length - a[0].length)) {
		if (name.startsWith(`${prefix}-`)) return { kind, short: name.slice(prefix.length + 1) };
	}
	if (/^(#|rgb|hsl|oklch|oklab|lab|lch|color\()/i.test(value.trim())) return { kind: "color", short: name };
	if (/^-?[\d.]+(rem|px|em)$/.test(value.trim())) return { kind: "size", short: name };
	return { kind: "other", short: name };
}

function stripComments(text) {
	return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

/** Pulls `--name: value;` out of @theme and :root-like blocks, keeping a trailing comment as the note. */
function readTokens(root, cssFiles) {
	const tokens = new Map();
	for (const file of cssFiles) {
		const abs = path.join(root, file);
		if (!fs.existsSync(abs)) continue;
		const raw = fs.readFileSync(abs, "utf8");
		const clean = stripComments(raw);
		const blockRe = /(@theme[^{]*|:root|html|\[data-[^\]]+\]|\.dark|:host)\s*\{/g;
		let m;
		while ((m = blockRe.exec(clean))) {
			const selector = m[1].trim();
			let depth = 1;
			let i = blockRe.lastIndex;
			while (i < clean.length && depth > 0) {
				if (clean[i] === "{") depth++;
				else if (clean[i] === "}") depth--;
				i++;
			}
			const start = blockRe.lastIndex;
			const body = clean.slice(start, i - 1);
			const declRe = /--([\w-]+)\s*:\s*([^;]+);/g;
			let d;
			while ((d = declRe.exec(body))) {
				const name = d[1];
				if (name.includes("--")) continue; // sub-tokens like --text-xl--line-height
				const value = d[2].trim();
				if (value === "initial") continue;
				const offset = start + d.index;
				const line = clean.slice(0, offset).split("\n").length;
				const lineText = raw.split("\n")[line - 1] ?? "";
				const note = lineText.match(/\/\*\s*(.*?)\s*\*\//)?.[1] ?? "";
				const isTheme = selector.startsWith("@theme");
				const existing = tokens.get(name);
				// The default definition wins; theme variants (dark, data-*) are listed as modes.
				if (existing) {
					if (!isTheme && selector !== ":root") existing.modes.push({ selector, value });
					continue;
				}
				const { kind, short } = classify(name, value);
				tokens.set(name, {
					name,
					cssVar: `--${name}`,
					short,
					kind,
					value,
					note,
					source: `${file}:${line}`,
					theme: isTheme,
					modes: [],
					usedBy: [],
					uses: 0,
				});
			}
			blockRe.lastIndex = i;
		}
	}
	// Resolve var(--x) chains so swatches can be drawn without the running CSS.
	const resolve = (value, seen = new Set()) =>
		value.replace(/var\(--([\w-]+)(?:\s*,\s*([^)]+))?\)/g, (all, n, fallback) => {
			if (seen.has(n)) return all;
			const t = tokens.get(n);
			if (t) return resolve(t.value, new Set([...seen, n]));
			return fallback ?? all;
		});
	for (const t of tokens.values()) {
		t.resolved = resolve(t.value);
		t.alias = /^var\(--[\w-]+\)$/.test(t.value) ? t.value.slice(6, -1) : null;
	}
	return tokens;
}

/** Regexes that find a token in code: as a Tailwind utility or as var(--name). */
function tokenMatchers(token) {
	const s = token.short.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const util = {
		color:
			"(?:bg|text|border(?:-[xytrbl])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|placeholder|caret|accent|shadow)",
		font: "font",
		text: "text",
		"font-weight": "font",
		leading: "leading",
		tracking: "tracking",
		radius: "rounded(?:-[a-z]{1,2})?",
		shadow: "(?:shadow|inset-shadow|drop-shadow)",
		spacing: "(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y|w|h|size|min-w|min-h|max-w|max-h|inset|top|right|bottom|left)",
		motion: "(?:ease|animate|duration)",
		effect: "blur",
		breakpoint: null,
		container: "(?:max-w|w)",
	}[token.kind];
	const res = [new RegExp(`var\\(${token.cssVar.replace(/-/g, "\\-")}\\b`, "g")];
	if (util && token.theme) {
		res.push(new RegExp(`(?<![\\w-])(?:[\\w-]+:)*${util}-${s}(?:/[\\w.\\[\\]]+)?(?![\\w-])`, "g"));
	}
	if (token.kind === "breakpoint" && token.theme) res.push(new RegExp(`(?<![\\w-])${s}:`, "g"));
	return res;
}

/* ─────────────────────── Hard-coded values ─────────────────────── */

const PALETTE =
	"(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const RULES = [
	{ id: "hex-color", label: "Hex colour", re: /#[0-9a-fA-F]{3,8}\b(?![\w-])/g },
	{
		id: "palette-color",
		label: "Default palette colour",
		re: new RegExp(`(?<![\\w-])(?:[\\w-]+:)*(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide)-${PALETTE}-\\d{2,3}\\b`, "g"),
	},
	{
		id: "arbitrary-value",
		label: "Arbitrary value",
		re: /(?<![\w-])(?:[\w-]+:)*[a-z][\w-]*-\[(?![^\]]*var\(--)[^\]\s]*\d[^\]\s]*\]/g,
	},
	{ id: "inline-style", label: "Inline style", re: /style=\{\{/g },
];

function isCommentLine(line) {
	const t = line.trim();
	return t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("{/*");
}

function findHardcoded(text) {
	const out = [];
	const lines = text.split("\n");
	lines.forEach((line, i) => {
		if (isCommentLine(line) || /systemap-ignore/.test(line)) return;
		for (const rule of RULES) {
			rule.re.lastIndex = 0;
			let m;
			while ((m = rule.re.exec(line))) {
				out.push({ line: i + 1, rule: rule.id, label: rule.label, match: m[0], snippet: line.trim().slice(0, 160) });
			}
		}
	});
	return out;
}

/* ─────────────────────────── States ─────────────────────────── */

const STATE_RE =
	/(?<![\w-])((?:group-|peer-)?(?:hover|focus|focus-visible|focus-within|active|disabled|checked|invalid|required|placeholder|open|visited|aria-[\w-]+|data-\[[^\]]+\]|data-[\w-]+|enabled|read-only|first|last|odd|even|empty|dark|rtl|ltr))(?:\/[\w-]+)?:([^\s"'`{}]+)/g;

function findStates(text) {
	const map = new Map();
	let m;
	STATE_RE.lastIndex = 0;
	while ((m = STATE_RE.exec(text))) {
		const state = m[1];
		if (!map.has(state)) map.set(state, new Set());
		map.get(state).add(m[2]);
	}
	return [...map.entries()].map(([state, classes]) => ({ state, classes: [...classes].slice(0, 24) }));
}

/* ─────────────────────── Components (types) ─────────────────────── */

function loadCompilerOptions(config) {
	if (!config.tsconfig) return { jsx: ts.JsxEmit.ReactJSX, allowJs: true, moduleResolution: ts.ModuleResolutionKind.Bundler };
	const read = ts.readConfigFile(config.tsconfig, ts.sys.readFile);
	const parsed = ts.parseJsonConfigFileContent(read.config ?? {}, ts.sys, path.dirname(config.tsconfig));
	return { ...parsed.options, noEmit: true, allowJs: true, skipLibCheck: true, incremental: false };
}

const humanize = (name) =>
	name
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/[-_]/g, " ")
		.replace(/^\w/, (c) => c.toUpperCase());

/** Makes a believable sample value for a prop from its type, so a component renders without setup. */
function sampleFor(checker, type, name, depth = 0) {
	if (depth > 3) return undefined;
	const flags = type.flags;
	if (type.isStringLiteral()) return type.value;
	if (type.isNumberLiteral()) return type.value;
	if (flags & ts.TypeFlags.BooleanLiteral) return checker.typeToString(type) === "true";
	if (type.isUnion()) {
		const parts = type.types.filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
		const str = parts.find((t) => t.flags & ts.TypeFlags.String);
		if (str) return sampleFor(checker, str, name, depth);
		if (parts.length) return sampleFor(checker, parts[0], name, depth);
	}
	if (flags & ts.TypeFlags.String) return /url|href|src/i.test(name) ? "#" : humanize(name);
	if (flags & ts.TypeFlags.Number) return /percent|progress|value/i.test(name) ? 60 : 3;
	if (flags & ts.TypeFlags.Boolean) return false;
	if (checker.isArrayType(type)) {
		const [el] = checker.getTypeArguments(type);
		if (!el) return [];
		return [0, 1, 2].map((i) => {
			const v = sampleFor(checker, el, name.replace(/s$/, ""), depth + 1);
			return typeof v === "string" ? `${v} ${i + 1}` : decorate(v, i);
		});
	}
	const text = checker.typeToString(type);
	if (/ReactNode|ReactElement|JSX\.Element/.test(text)) return { $node: humanize(name) };
	if (type.getCallSignatures().length) return { $fn: true };
	if (flags & ts.TypeFlags.Object) {
		const obj = {};
		for (const prop of checker.getPropertiesOfType(type)) {
			const decl = prop.valueDeclaration ?? prop.declarations?.[0];
			if (!decl) continue;
			const optional = prop.flags & ts.SymbolFlags.Optional;
			const pt = checker.getTypeOfSymbolAtLocation(prop, decl);
			if (optional && pt.getCallSignatures().length) continue;
			if (optional && depth > 0) continue;
			const v = sampleFor(checker, checker.getNonNullableType(pt), prop.name, depth + 1);
			if (v !== undefined) obj[prop.name] = v;
		}
		return obj;
	}
	return undefined;
}

/** Array items get distinct ids/labels so lists render as lists. */
function decorate(v, i) {
	if (!v || typeof v !== "object" || Array.isArray(v) || v.$node || v.$fn) return v;
	const out = { ...v };
	for (const [k, val] of Object.entries(out)) {
		if (typeof val === "string") out[k] = /^(id|key|value)$/i.test(k) ? `${k}-${i + 1}` : `${val} ${i + 1}`;
	}
	return out;
}

/** Union members in the order the code writes them (the checker's own order is arbitrary). */
function writtenOrder(checker, decl, values) {
	let node = decl.type;
	for (let i = 0; node && i < 4; i++) {
		if (ts.isUnionTypeNode(node)) {
			const written = node.types
				.map((t) => (ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal) ? t.literal.text : null))
				.filter((v) => v !== null);
			const set = new Set(values);
			if (written.length === values.length && written.every((v) => set.has(v))) return written;
			return values;
		}
		if (ts.isTypeReferenceNode(node)) {
			let sym = checker.getSymbolAtLocation(node.typeName);
			if (sym && sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
			const d = sym?.declarations?.find((x) => ts.isTypeAliasDeclaration(x));
			node = d?.type;
		} else if (ts.isParenthesizedTypeNode(node)) node = node.type;
		else break;
	}
	return values;
}

function propsOfComponent(checker, symbol, node, root) {
	const type = checker.getTypeOfSymbolAtLocation(symbol, node);
	const sigs = type.getCallSignatures();
	if (!sigs.length) return null;
	const param = sigs[0].getParameters()[0];
	if (!param) return { props: [], acceptsChildren: false };
	const pType = checker.getTypeOfSymbolAtLocation(param, node);
	const all = checker.getPropertiesOfType(pType);
	const acceptsChildren = all.some((p) => p.name === "children");
	const props = [];
	for (const prop of all) {
		const decl = prop.valueDeclaration ?? prop.declarations?.[0];
		if (!decl) continue;
		const file = decl.getSourceFile().fileName;
		// Only props the project declares; skip the hundreds inherited from React/HTML types.
		if (file.includes("node_modules")) continue;
		const raw = checker.getTypeOfSymbolAtLocation(prop, decl);
		const t = checker.getNonNullableType(raw);
		const optional = Boolean(prop.flags & ts.SymbolFlags.Optional);
		let control = "none";
		let values = [];
		if (t.isUnion() && t.types.every((x) => x.isStringLiteral())) {
			control = "select";
			values = writtenOrder(checker, decl, t.types.map((x) => x.value));
		} else if (t.isUnion() && t.types.every((x) => x.isNumberLiteral())) {
			control = "select";
			values = t.types.map((x) => x.value);
		} else if (t.flags & (ts.TypeFlags.Boolean | ts.TypeFlags.BooleanLiteral) || checker.typeToString(t) === "boolean") {
			control = "boolean";
		} else if (t.flags & ts.TypeFlags.String) control = "text";
		else if (t.flags & ts.TypeFlags.Number) control = "number";
		else if (/ReactNode|ReactElement|JSX\.Element/.test(checker.typeToString(t))) control = "node";
		else if (t.getCallSignatures().length) control = "function";
		props.push({
			name: prop.name,
			type: checker.typeToString(t).slice(0, 140),
			optional,
			control,
			values,
			description: ts.displayPartsToString(prop.getDocumentationComment(checker)),
			sample: optional ? undefined : sampleFor(checker, t, prop.name),
			declaredIn: rel(root, file),
		});
	}
	return { props, acceptsChildren };
}

/** Defaults from `({ variant = "primary" })` destructuring in the component function. */
function defaultsOf(node) {
	const out = {};
	const visit = (n) => {
		if (ts.isFunctionLike(n) && n.parameters?.[0] && ts.isObjectBindingPattern(n.parameters[0].name)) {
			for (const el of n.parameters[0].name.elements) {
				if (!el.initializer || !ts.isIdentifier(el.name)) continue;
				const init = el.initializer;
				if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) out[el.name.text] = init.text;
				else if (ts.isNumericLiteral(init)) out[el.name.text] = Number(init.text);
				else if (init.kind === ts.SyntaxKind.TrueKeyword) out[el.name.text] = true;
				else if (init.kind === ts.SyntaxKind.FalseKeyword) out[el.name.text] = false;
			}
			return;
		}
		ts.forEachChild(n, visit);
	};
	visit(node);
	return out;
}

function docOf(checker, symbol, sourceFile, first) {
	const doc = ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim();
	if (doc || !first) return doc;
	// Fall back to the file's opening comment block.
	const m = sourceFile.text.match(/^\s*(?:import[^\n]*\n)*\s*\/\*\*([\s\S]*?)\*\//);
	return m ? m[1].replace(/^\s*\* ?/gm, "").trim() : "";
}

function scanComponents(config, tokens) {
	const { root } = config;
	const files = config.componentDirs
		.flatMap((d) => walk(path.join(root, d)))
		.filter((f) => COMPONENT_EXT.test(f) && !SKIP_FILE.test(f))
		.filter((f) => !config.ignore.some((ig) => rel(root, f).includes(ig)));

	const options = loadCompilerOptions(config);
	const program = ts.createProgram(files, options);
	const checker = program.getTypeChecker();
	const fileSet = new Set(files.map((f) => path.resolve(f)));

	const components = [];
	for (const file of files) {
		const sf = program.getSourceFile(file);
		if (!sf) continue;
		const moduleSymbol = checker.getSymbolAtLocation(sf);
		const exportsList = moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : [];
		const text = sf.text;
		const relFile = rel(root, file);

		// Internal imports (other component files).
		const imports = [];
		const external = new Set();
		for (const stmt of sf.statements) {
			if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
			const spec = stmt.moduleSpecifier.text;
			const resolved = ts.resolveModuleName(spec, file, options, ts.sys).resolvedModule;
			if (resolved && !resolved.isExternalLibraryImport) {
				const target = path.resolve(resolved.resolvedFileName);
				if (fileSet.has(target)) imports.push(rel(root, target));
			} else if (!spec.startsWith(".")) {
				external.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
			}
		}

		const exported = [];
		for (const sym of exportsList) {
			const name = sym.getName();
			if (!/^[A-Z]/.test(name)) continue;
			const target = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
			const decl = target.valueDeclaration ?? target.declarations?.[0];
			if (!decl || path.resolve(decl.getSourceFile().fileName) !== path.resolve(file)) continue;
			if (!(target.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable | ts.SymbolFlags.Class))) continue;
			const info = propsOfComponent(checker, target, decl, root);
			if (!info) continue;
			const defaults = defaultsOf(decl);
			for (const p of info.props) if (p.name in defaults) p.default = defaults[p.name];
			exported.push({
				name,
				description: docOf(checker, target, sf, exported.length === 0),
				props: info.props,
				acceptsChildren: info.acceptsChildren,
				defaults,
			});
		}
		if (!exported.length) continue;

		// Tokens this file uses.
		const usedTokens = [];
		for (const t of tokens.values()) {
			let count = 0;
			for (const re of tokenMatchers(t)) {
				re.lastIndex = 0;
				count += text.match(re)?.length ?? 0;
			}
			if (count) {
				usedTokens.push({ name: t.name, count });
				t.usedBy.push(relFile);
			}
		}

		const dirRoot = config.componentDirs.find((d) => relFile.startsWith(`${d}/`)) ?? "";
		const group = path.posix.dirname(relFile.slice(dirRoot.length + 1)) || ".";
		components.push({
			id: relFile,
			file: relFile,
			title: exported[0].name,
			group: group === "." ? path.posix.basename(dirRoot) : `${path.posix.basename(dirRoot)}/${group}`,
			exports: exported,
			imports: [...new Set(imports)],
			external: [...external],
			importedBy: [],
			tokens: usedTokens.sort((a, b) => b.count - a.count),
			states: findStates(text),
			hardcoded: findHardcoded(text),
			lines: text.split("\n").length,
		});
	}

	const byFile = new Map(components.map((c) => [c.file, c]));
	for (const c of components) for (const i of c.imports) byFile.get(i)?.importedBy.push(c.file);
	for (const c of components) {
		const isPattern =
			config.patterns.some((p) => c.file.includes(p) || c.exports.some((e) => e.name === p)) ||
			c.imports.length >= 2;
		c.kind = isPattern ? "pattern" : "component";
	}
	return components;
}

/* ─────────────────────────── Usage ─────────────────────────── */

function scanUsage(config, components, tokens) {
	const { root } = config;
	const defined = new Set(components.map((c) => path.join(root, c.file)));
	const files = config.usageDirs
		.flatMap((d) => walk(path.join(root, d)))
		.filter((f) => CODE_EXT.test(f) && !SKIP_FILE.test(f));

	const owners = new Map();
	for (const c of components) {
		for (const e of c.exports) {
			if (!owners.has(e.name)) owners.set(e.name, []);
			owners.get(e.name).push(c.file);
		}
	}

	const tokenList = [...tokens.values()].map((t) => ({ t, res: tokenMatchers(t) }));
	for (const file of files) {
		const text = fs.readFileSync(file, "utf8");
		const relFile = rel(root, file);
		const area = relFile.split("/").slice(0, relFile.startsWith("src/") ? 3 : 2).slice(0, -1).join("/") || relFile;
		for (const { t, res } of tokenList) {
			for (const re of res) {
				re.lastIndex = 0;
				t.uses += text.match(re)?.length ?? 0;
			}
		}
		if (defined.has(file)) continue;
		for (const c of components) {
			for (const e of c.exports) {
				const re = new RegExp(`<${e.name}(?=[\\s/>.])`, "g");
				const n = text.match(re)?.length ?? 0;
				if (!n) continue;
				e.usage ??= { total: 0, files: 0, byArea: {}, locations: [] };
				e.usage.total += n;
				e.usage.files += 1;
				e.usage.byArea[area] = (e.usage.byArea[area] ?? 0) + n;
				if (e.usage.locations.length < 40) e.usage.locations.push({ file: relFile, count: n });
			}
		}
	}
	for (const c of components) {
		for (const e of c.exports) {
			e.usage ??= { total: 0, files: 0, byArea: {}, locations: [] };
			e.ambiguous = (owners.get(e.name)?.length ?? 0) > 1;
		}
		c.usageTotal = c.exports.reduce((s, e) => s + e.usage.total, 0);
	}
	return files.length;
}

/* ─────────────────────────── Entry ─────────────────────────── */

export function scan(config) {
	const started = Date.now();
	const tokens = readTokens(config.root, config.css);
	const components = scanComponents(config, tokens);
	const scannedFiles = scanUsage(config, components, tokens);
	for (const t of tokens.values()) t.usedBy = [...new Set(t.usedBy)];

	const tokenArr = [...tokens.values()];
	const hardcoded = components.reduce((s, c) => s + c.hardcoded.length, 0);
	const unusedTokens = tokenArr.filter((t) => t.uses === 0).length;
	const unusedComponents = components.filter((c) => c.usageTotal === 0).length;
	// One number for the whole system: start at 100, lose points for drift.
	const score = Math.max(
		0,
		Math.round(
			100 -
				Math.min(40, (hardcoded / Math.max(1, components.length)) * 10) -
				Math.min(30, (unusedTokens / Math.max(1, tokenArr.length)) * 60) -
				Math.min(30, (unusedComponents / Math.max(1, components.length)) * 60),
		),
	);

	return {
		project: config.name,
		root: config.root,
		dir: config.dir,
		framework: config.framework,
		componentDirs: config.componentDirs,
		css: config.css,
		tokens: tokenArr,
		components,
		examples: config.examples,
		health: { score, hardcoded, unusedTokens, unusedComponents, scannedFiles },
		scannedAt: new Date().toISOString(),
		ms: Date.now() - started,
	};
}
