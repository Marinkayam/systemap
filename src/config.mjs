// Finds what systemap needs in a project: where the components and the tokens
// live. Everything can be overridden in systemap.config.json at the project root.
import fs from "node:fs";
import path from "node:path";

const IGNORE_DIRS = new Set([
	"node_modules",
	".git",
	".next",
	"dist",
	"build",
	"out",
	"coverage",
	".turbo",
	".vercel",
	"systemap-dist",
	"ios",
	"android",
]);

export function walk(dir, files = []) {
	let entries;
	try {
		entries = fs.readdirSync(dir, { withFileTypes: true });
	} catch {
		return files;
	}
	for (const entry of entries) {
		if (entry.name.startsWith(".") && entry.name !== ".") continue;
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!IGNORE_DIRS.has(entry.name)) walk(full, files);
		} else files.push(full);
	}
	return files;
}

const exists = (p) => fs.existsSync(p);

/** Component folders, most specific first: a dedicated DS folder beats "all components". */
function detectComponentDirs(root) {
	const candidates = [
		"src/components/ds",
		"src/components/ui",
		"components/ds",
		"components/ui",
		"src/design-system",
		"src/ui",
	];
	const found = candidates.filter((c) => exists(path.join(root, c)));
	if (found.length) return found;
	// Monorepos: packages/*/src/components
	const packages = path.join(root, "packages");
	if (exists(packages)) {
		for (const pkg of fs.readdirSync(packages)) {
			for (const sub of ["src/components", "components", "src"]) {
				const rel = path.join("packages", pkg, sub);
				if (exists(path.join(root, rel))) {
					found.push(rel);
					break;
				}
			}
		}
		if (found.length) return found;
	}
	for (const c of ["src/components", "components", "app/components"]) {
		if (exists(path.join(root, c))) return [c];
	}
	return [];
}

/** CSS files that declare design tokens (@theme blocks or :root custom properties). */
function detectTokenCss(root) {
	return walk(root)
		.filter((f) => f.endsWith(".css") && !f.endsWith(".module.css"))
		.filter((f) => {
			const text = fs.readFileSync(f, "utf8");
			return /@theme\b/.test(text) || /:root\s*\{[^}]*--[\w-]+\s*:/.test(text);
		})
		.map((f) => path.relative(root, f));
}

function readJson(file) {
	try {
		return JSON.parse(fs.readFileSync(file, "utf8"));
	} catch {
		return null;
	}
}

export function resolveConfig(rootArg) {
	const root = path.resolve(rootArg ?? process.cwd());
	const pkg = readJson(path.join(root, "package.json")) ?? {};
	const user = readJson(path.join(root, "systemap.config.json")) ?? {};
	const deps = { ...pkg.dependencies, ...pkg.devDependencies };

	const componentDirs = user.components ?? detectComponentDirs(root);
	const css = user.css ?? detectTokenCss(root);
	const tsconfig = ["tsconfig.app.json", "tsconfig.json"]
		.map((f) => path.join(root, f))
		.find(exists);

	return {
		root,
		name: user.name ?? pkg.name ?? path.basename(root),
		componentDirs,
		css,
		// Where to count how often each component is used.
		usageDirs:
			user.usage ??
			["src", "app", "apps", "packages", "components", "pages"].filter((d) =>
				exists(path.join(root, d)),
			),
		tsconfig,
		dir: user.dir ?? "ltr",
		examples: user.examples ?? {},
		patterns: user.patterns ?? [],
		ignore: user.ignore ?? [],
		framework: deps.next ? "next" : "react",
		tailwind: Boolean(deps.tailwindcss || deps["@tailwindcss/vite"]),
		hasPostcss: [
			"postcss.config.mjs",
			"postcss.config.js",
			"postcss.config.cjs",
			"postcss.config.ts",
		].some((f) => exists(path.join(root, f))),
	};
}
