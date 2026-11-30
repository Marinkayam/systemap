import { Component as ReactComponent, type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";
import { loaders } from "virtual:systemap/components";
import data from "virtual:systemap/data";
import type { Component, Export } from "./types";

const cache = new Map<string, Promise<Record<string, unknown>>>();

export function loadModule(file: string) {
	let p = cache.get(file);
	if (!p) {
		const load = loaders[file];
		p = load ? load() : Promise.reject(new Error(`No loader for ${file}`));
		cache.set(file, p);
	}
	return p;
}

function isRenderable(v: unknown): v is ComponentType<Record<string, unknown>> {
	return typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in v);
}

export function useExport(file: string, name: string) {
	const [state, setState] = useState<{ comp?: ComponentType<Record<string, unknown>>; error?: string }>({});
	useEffect(() => {
		let alive = true;
		setState({});
		loadModule(file)
			.then((mod) => {
				if (!alive) return;
				const c = mod[name];
				setState(isRenderable(c) ? { comp: c } : { error: `${name} is not a component` });
			})
			.catch((e: unknown) => alive && setState({ error: e instanceof Error ? e.message : String(e) }));
		return () => {
			alive = false;
		};
	}, [file, name]);
	return state;
}

/** Turns scanned samples into real values: {$node} → text, {$fn} → no-op. */
function hydrate(v: unknown): unknown {
	if (Array.isArray(v)) return v.map(hydrate);
	if (v && typeof v === "object") {
		if ("$node" in v) return String((v as { $node: string }).$node);
		if ("$fn" in v) return () => {};
		return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, hydrate(x)]));
	}
	return v;
}

/** The props a component needs to render on its own: samples for required props plus the user's example. */
const OPEN_PROP = /^(open|isOpen|visible|show|shown|expanded|active)$/;

export function baseProps(ex: Export): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const p of ex.props) {
		if (p.name === "children") continue;
		if (!p.optional && p.sample !== undefined) out[p.name] = hydrate(p.sample);
		// Show something: overlays open, and an optional option without a default takes its first value.
		if (p.control === "boolean" && OPEN_PROP.test(p.name)) out[p.name] = true;
		else if (p.optional && p.control === "select" && p.default === undefined && p.values.length) out[p.name] = p.values[0];
	}
	return { ...out, ...(data.examples[ex.name] ?? {}) };
}

export function childrenFor(ex: Export, text?: string): ReactNode {
	const childProp = ex.props.find((p) => p.name === "children");
	if (!ex.acceptsChildren && !childProp) return undefined;
	if (data.examples[ex.name] && "children" in data.examples[ex.name]) return data.examples[ex.name].children as ReactNode;
	if (childProp?.sample !== undefined) return hydrate(childProp.sample) as ReactNode;
	return text ?? ex.name;
}

class Boundary extends ReactComponent<{ children: ReactNode; fallback: (error: string) => ReactNode; resetKey: string }, { error: string | null }> {
	state = { error: null as string | null };
	static getDerivedStateFromError(e: unknown) {
		return { error: e instanceof Error ? e.message : String(e) };
	}
	componentDidUpdate(prev: { resetKey: string }) {
		if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
	}
	render() {
		return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
	}
}

export function Render({
	component,
	ex,
	props = {},
	text,
	compact,
}: {
	component: Component;
	ex: Export;
	props?: Record<string, unknown>;
	text?: string;
	compact?: boolean;
}) {
	const { comp: Comp, error } = useExport(component.file, ex.name);
	const fallback = (msg: string) => (
		<div className={compact ? "sm-render-dot" : "sm-render-error"} title={msg}>
			{compact ? "can’t render" : (
				<>
					<strong>Can’t render on its own</strong>
					<span>{msg.split("\n")[0].slice(0, 160)}</span>
					<span className="sm-muted">
						Add an example in <code>systemap.config.json</code> → <code>examples.{ex.name}</code>
					</span>
				</>
			)}
		</div>
	);
	if (error) return fallback(error);
	if (!Comp) return <span className="sm-muted">…</span>;
	const all = { ...baseProps(ex), ...props };
	const children = childrenFor(ex, text);
	const bare = <Comp {...all} />;
	return (
		<EmptyWatch compact={compact} name={ex.name}>
			<Boundary
				resetKey={JSON.stringify(all)}
				fallback={(msg) =>
					// Inputs and other void elements take no children: try again without.
					/void element/.test(msg) ? <Boundary resetKey="bare" fallback={fallback}>{bare}</Boundary> : fallback(msg)
				}
			>
				{children === undefined ? bare : <Comp {...all}>{children}</Comp>}
			</Boundary>
		</EmptyWatch>
	);
}

/** Says so when a component renders nothing with the sample props. */
function EmptyWatch({ children, compact, name }: { children: ReactNode; compact?: boolean; name: string }) {
	const ref = useRef<HTMLSpanElement>(null);
	const [empty, setEmpty] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const check = () => setEmpty(el.childNodes.length === 0);
		check();
		const obs = new MutationObserver(check);
		obs.observe(el, { childList: true });
		return () => obs.disconnect();
	});
	return (
		<>
			<span ref={ref} className="sm-contents">
				{children}
			</span>
			{empty ? (
				compact ? (
					<span className="sm-render-dot">renders nothing</span>
				) : (
					<div className="sm-render-error is-quiet">
						<strong>Renders nothing with sample props</strong>
						<span>
							It probably needs real data. Add one in <code>systemap.config.json</code> → <code>examples.{name}</code>
						</span>
					</div>
				)
			) : null}
		</>
	);
}

/** The JSX someone would write for these props. */
export function snippet(ex: Export, props: Record<string, unknown>, text?: string) {
	const attrs = Object.entries(props)
		.filter(([k, v]) => v !== undefined && v !== false && ex.props.find((p) => p.name === k)?.default !== v)
		.map(([k, v]) => (v === true ? k : typeof v === "string" ? `${k}="${v}"` : `${k}={${JSON.stringify(v)}}`));
	const open = [ex.name, ...attrs].join(" ");
	const child = ex.acceptsChildren || ex.props.some((p) => p.name === "children") ? (text ?? ex.name) : null;
	return child ? `<${open}>${child}</${ex.name}>` : `<${open} />`;
}
