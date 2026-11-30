// Serves the library: the viewer app, the project's own components and CSS,
// and the scan result as virtual modules. Rescans when the design system changes.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { scan } from "./scan.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerRoot = path.resolve(here, "../viewer");
const shims = path.join(here, "shims");

const DATA = "virtual:systemap/data";
const COMPONENTS = "virtual:systemap/components";
const PROJECT_CSS = "virtual:systemap/project-css";

const toFs = (abs) => `/@fs${abs.split(path.sep).join("/")}`;

function systemapPlugin(config, state) {
	const resolved = (id) => `\0${id}`;
	let timer;
	return {
		name: "systemap",
		enforce: "pre",
		resolveId(id) {
			if (id === DATA || id === COMPONENTS || id === PROJECT_CSS) return resolved(id);
			if (id === `${PROJECT_CSS}.css`) return resolved(id);
		},
		load(id) {
			if (id === resolved(DATA)) return `export default ${JSON.stringify(state.inventory)};`;
			if (id === resolved(COMPONENTS)) {
				const lines = state.inventory.components.map(
					(c) => `  ${JSON.stringify(c.file)}: () => import(${JSON.stringify(toFs(path.join(config.root, c.file)))}),`,
				);
				return `export const loaders = {\n${lines.join("\n")}\n};`;
			}
			if (id === resolved(PROJECT_CSS)) {
				return config.css.map((f) => `import ${JSON.stringify(toFs(path.join(config.root, f)))};`).join("\n");
			}
		},
		configureServer(server) {
			const watched = [...config.componentDirs, ...config.css].map((p) => path.join(config.root, p));
			server.watcher.add(watched);
			const onChange = (file) => {
				if (!watched.some((w) => file.startsWith(w))) return;
				clearTimeout(timer);
				timer = setTimeout(() => {
					try {
						state.inventory = scan(config);
						const mod = server.moduleGraph.getModuleById(resolved(DATA));
						if (mod) server.moduleGraph.invalidateModule(mod);
						server.ws.send({ type: "full-reload" });
						console.log(`  systemap · rescanned (${state.inventory.components.length} components, ${state.inventory.ms} ms)`);
					} catch (e) {
						console.error("  systemap · rescan failed:", e.message);
					}
				}, 400);
			};
			server.watcher.on("change", onChange);
			server.watcher.on("add", onChange);
			server.watcher.on("unlink", onChange);
		},
	};
}

function packageDir(root, name) {
	try {
		const req = createRequire(path.join(root, "package.json"));
		return path.dirname(req.resolve(`${name}/package.json`));
	} catch {
		return null;
	}
}

function tsconfigAliases(config) {
	if (!config.tsconfig) return [];
	try {
		const raw = fs.readFileSync(config.tsconfig, "utf8").replace(/\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1");
		const json = JSON.parse(raw);
		const base = path.resolve(path.dirname(config.tsconfig), json.compilerOptions?.baseUrl ?? ".");
		const paths = json.compilerOptions?.paths ?? {};
		return Object.entries(paths)
			.filter(([key, targets]) => targets?.length)
			.map(([key, targets]) => {
				const target = path.resolve(base, targets[0].replace(/\/\*$/, ""));
				if (key.endsWith("/*")) {
					const prefix = key.slice(0, -2).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
					return { find: new RegExp(`^${prefix}/`), replacement: `${target}/` };
				}
				return { find: new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), replacement: target };
			});
	} catch {
		return [];
	}
}

export async function viteConfig(config, state, { port, outDir } = {}) {
	const alias = [];
	// One React for the viewer and the project's components: the project's own.
	for (const name of ["react", "react-dom"]) {
		const dir = packageDir(config.root, name);
		if (!dir) throw new Error(`systemap needs "${name}" installed in ${config.root}. Run your package manager's install first.`);
		alias.push({ find: new RegExp(`^${name}(/.*)?$`), replacement: `${dir}$1` });
	}
	if (config.framework === "next") {
		alias.push(
			{ find: /^next\/link$/, replacement: path.join(shims, "next-link.jsx") },
			{ find: /^next\/image$/, replacement: path.join(shims, "next-image.jsx") },
			{ find: /^next\/navigation$/, replacement: path.join(shims, "next-navigation.js") },
			{ find: /^next\/dynamic$/, replacement: path.join(shims, "next-dynamic.jsx") },
			{ find: /^next\/font\/.*$/, replacement: path.join(shims, "next-font.js") },
			{ find: /^server-only$/, replacement: path.join(shims, "empty.js") },
			{ find: /^client-only$/, replacement: path.join(shims, "empty.js") },
		);
	}
	alias.push(...tsconfigAliases(config));

	const plugins = [systemapPlugin(config, state), react()];
	const css = {};
	if (config.hasPostcss) {
		css.postcss = config.root;
	} else if (config.tailwind) {
		const { default: tailwind } = await import("@tailwindcss/vite");
		plugins.push(tailwind());
	}

	return {
		configFile: false,
		root: viewerRoot,
		base: "./",
		logLevel: "warn",
		plugins,
		css,
		resolve: { alias },
		define: {
			"process.env.NODE_ENV": JSON.stringify(outDir ? "production" : "development"),
			"process.env": "{}",
		},
		server: {
			port: port ?? 6060,
			strictPort: false,
			fs: { allow: [config.root, path.resolve(here, "..")] },
		},
		optimizeDeps: {
			entries: [
				path.join(viewerRoot, "index.html"),
				...state.inventory.components.map((c) => path.join(config.root, c.file)),
			],
		},
		build: outDir ? { outDir, emptyOutDir: true } : undefined,
	};
}
