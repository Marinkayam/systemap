#!/usr/bin/env node
// systemap — your component library, built from your code.
import fs from "node:fs";
import path from "node:path";
import { build, createServer } from "vite";
import { resolveConfig } from "../src/config.mjs";
import { scan } from "../src/scan.mjs";
import { viteConfig } from "../src/vite.mjs";

const HELP = `
  systemap · your component library, built from your code

  Usage
    npx systemap [dev] [project]     open the live library (default)
    npx systemap build [project]     write a static site to systemap-dist/ to share
    npx systemap scan [project]      print the scan as JSON
    npx systemap init [project]      write systemap.config.json with what was found

  Options
    --port <n>     dev server port (default 6060)
    --out <dir>    build output (default systemap-dist)
`;

const args = process.argv.slice(2);
const flag = (name) => {
	const i = args.indexOf(`--${name}`);
	if (i === -1) return undefined;
	const v = args[i + 1];
	args.splice(i, 2);
	return v;
};
const port = flag("port");
const out = flag("out");
const commands = new Set(["dev", "build", "scan", "init", "help"]);
const command = commands.has(args[0]) ? args.shift() : "dev";
if (command === "help" || args.includes("--help") || args.includes("-h")) {
	console.log(HELP);
	process.exit(0);
}

const config = resolveConfig(args[0]);
// Tailwind looks for class names relative to the working directory.
process.chdir(config.root);

const log = (msg) => console.log(`  ${msg}`);

if (command === "init") {
	const file = path.join(config.root, "systemap.config.json");
	if (fs.existsSync(file)) {
		log(`systemap.config.json already exists in ${config.root}`);
		process.exit(0);
	}
	const body = {
		name: config.name,
		components: config.componentDirs,
		css: config.css,
		usage: config.usageDirs,
		dir: config.dir,
		patterns: [],
		ignore: [],
		examples: {},
	};
	fs.writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`);
	log(`wrote systemap.config.json — edit it if a folder or a CSS file is missing`);
	process.exit(0);
}

if (!config.componentDirs.length) {
	log("No component folder found. Add one to systemap.config.json: { \"components\": [\"src/components\"] }");
	process.exit(1);
}

log(`systemap · scanning ${config.name}`);
log(`components: ${config.componentDirs.join(", ")}`);
log(`tokens:     ${config.css.join(", ") || "none found"}`);
const state = { inventory: scan(config) };
const inv = state.inventory;
log(
	`found ${inv.components.length} component files, ${inv.tokens.length} tokens · health ${inv.health.score}/100 (${inv.ms} ms)`,
);

if (command === "scan") {
	console.log(JSON.stringify(inv, null, 2));
	process.exit(0);
}

if (command === "build") {
	const outDir = path.resolve(config.root, out ?? "systemap-dist");
	await build(await viteConfig(config, state, { outDir }));
	log(`built ${path.relative(process.cwd(), outDir) || outDir}/ — upload it anywhere static (Vercel, Netlify, GitHub Pages)`);
	process.exit(0);
}

const server = await createServer(await viteConfig(config, state, { port: port ? Number(port) : undefined }));
await server.listen();
const url = server.resolvedUrls?.local?.[0] ?? `http://localhost:${server.config.server.port}/`;
log("");
log(`library ready → ${url}`);
log("it rescans by itself when your components or tokens change");
