export type Token = {
	name: string;
	cssVar: string;
	short: string;
	kind: string;
	value: string;
	resolved: string;
	alias: string | null;
	note: string;
	source: string;
	theme: boolean;
	modes: { selector: string; value: string }[];
	usedBy: string[];
	uses: number;
};

export type Prop = {
	name: string;
	type: string;
	optional: boolean;
	control: "select" | "boolean" | "text" | "number" | "node" | "function" | "none";
	values: (string | number)[];
	description: string;
	sample?: unknown;
	default?: unknown;
	declaredIn: string;
};

export type Usage = {
	total: number;
	files: number;
	byArea: Record<string, number>;
	locations: { file: string; count: number }[];
};

export type Export = {
	name: string;
	description: string;
	props: Prop[];
	acceptsChildren: boolean;
	defaults: Record<string, unknown>;
	usage: Usage;
	ambiguous: boolean;
};

export type Finding = { line: number; rule: string; label: string; match: string; snippet: string };

export type Component = {
	id: string;
	file: string;
	title: string;
	group: string;
	kind: "component" | "pattern";
	exports: Export[];
	imports: string[];
	external: string[];
	importedBy: string[];
	tokens: { name: string; count: number }[];
	states: { state: string; classes: string[] }[];
	hardcoded: Finding[];
	usageTotal: number;
	lines: number;
};

export type Inventory = {
	project: string;
	root: string;
	dir: "ltr" | "rtl";
	framework: string;
	componentDirs: string[];
	css: string[];
	tokens: Token[];
	components: Component[];
	examples: Record<string, Record<string, unknown>>;
	health: { score: number; hardcoded: number; unusedTokens: number; unusedComponents: number; scannedFiles: number };
	scannedAt: string;
	ms: number;
};
