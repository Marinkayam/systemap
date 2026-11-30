import { useEffect, useMemo, useState } from "react";
import data from "virtual:systemap/data";
import { Render, baseProps, snippet } from "../preview";
import type { Component, Export, Prop } from "../types";
import { Chip, Section, Stage, Swatch, navigate } from "../ui";

const tokenByName = new Map(data.tokens.map((t) => [t.name, t]));
const componentByFile = new Map(data.components.map((c) => [c.file, c]));

function Controls({
	ex,
	values: own,
	onChange,
	text,
	onText,
}: {
	ex: Export;
	values: Record<string, unknown>;
	onChange: (name: string, value: unknown) => void;
	text: string;
	onText: (t: string) => void;
}) {
	// What the preview actually uses: the user's choices over the sample props.
	const values = { ...baseProps(ex), ...own };
	const controllable = ex.props.filter((p) => ["select", "boolean", "text", "number"].includes(p.control));
	const hasChildren = ex.acceptsChildren || ex.props.some((p) => p.name === "children");
	if (!controllable.length && !hasChildren) return <p className="sm-muted">This component has no props to play with.</p>;
	return (
		<div className="sm-controls">
			{hasChildren ? (
				<label className="sm-control">
					<span>children</span>
					<input className="sm-input" value={text} onChange={(e) => onText(e.target.value)} />
				</label>
			) : null}
			{controllable.map((p) => (
				<label key={p.name} className="sm-control" title={p.description}>
					<span>
						{p.name}
						{p.optional ? null : <em> *</em>}
					</span>
					{p.control === "select" ? (
						<select
							className="sm-input"
							value={String(values[p.name] ?? p.default ?? "")}
							onChange={(e) => {
								const v = p.values.find((x) => String(x) === e.target.value);
								onChange(p.name, v === undefined ? undefined : v);
							}}
						>
							{p.default === undefined ? <option value="">—</option> : null}
							{p.values.map((v) => (
								<option key={String(v)} value={String(v)}>
									{String(v)}
								</option>
							))}
						</select>
					) : p.control === "boolean" ? (
						<input
							type="checkbox"
							className="sm-check"
							checked={Boolean(values[p.name] ?? p.default)}
							onChange={(e) => onChange(p.name, e.target.checked)}
						/>
					) : p.control === "number" ? (
						<input
							type="number"
							className="sm-input"
							value={String(values[p.name] ?? p.default ?? "")}
							onChange={(e) => onChange(p.name, e.target.value === "" ? undefined : Number(e.target.value))}
						/>
					) : (
						<input
							className="sm-input"
							value={String(values[p.name] ?? p.default ?? "")}
							onChange={(e) => onChange(p.name, e.target.value || undefined)}
						/>
					)}
				</label>
			))}
		</div>
	);
}

function Variants({ component, ex }: { component: Component; ex: Export }) {
	const selects = ex.props.filter((p) => p.control === "select" && p.values.length > 1);
	const booleans = ex.props.filter((p) => p.control === "boolean");
	if (!selects.length && !booleans.length) return null;
	const [row, col] = selects;
	const matrix = row && col && row.values.length * col.values.length <= 40;
	const rest = matrix ? selects.slice(2) : selects;
	return (
		<Section title="Variants" hint="Every value of every option, rendered from your code.">
			{matrix ? (
				<Stage>
					<div className="sm-matrix" style={{ gridTemplateColumns: `auto repeat(${col.values.length}, auto)` }}>
						<span className="sm-axis">
							{row.name} ↓ · {col.name} →
						</span>
						{col.values.map((c) => (
							<span key={String(c)} className="sm-axis">
								{String(c)}
							</span>
						))}
						{row.values.map((r) => (
							<div key={String(r)} className="sm-matrix-row">
								<span className="sm-axis">{String(r)}</span>
								{col.values.map((c) => (
									<div key={String(c)} className="sm-cell">
										<Render component={component} ex={ex} props={{ [row.name]: r, [col.name]: c }} compact />
									</div>
								))}
							</div>
						))}
					</div>
				</Stage>
			) : null}
			{rest.map((p) => (
				<VariantRow key={p.name} component={component} ex={ex} prop={p} values={p.values} />
			))}
			{booleans.map((p) => (
				<VariantRow key={p.name} component={component} ex={ex} prop={p} values={[false, true]} />
			))}
		</Section>
	);
}

function VariantRow({ component, ex, prop, values }: { component: Component; ex: Export; prop: Prop; values: (string | number | boolean)[] }) {
	return (
		<div className="sm-variant">
			<div className="sm-variant-title">{prop.name}</div>
			<Stage>
				<div className="sm-row">
					{values.map((v) => (
						<div key={String(v)} className="sm-sample">
							<Render component={component} ex={ex} props={{ [prop.name]: v }} compact />
							<span className="sm-caption">{String(v)}</span>
						</div>
					))}
				</div>
			</Stage>
		</div>
	);
}

function PropsTable({ ex }: { ex: Export }) {
	if (!ex.props.length) return <p className="sm-muted">No props of its own (it may pass everything to an HTML element).</p>;
	return (
		<table className="sm-table">
			<thead>
				<tr>
					<th>Prop</th>
					<th>Type</th>
					<th>Default</th>
					<th>Description</th>
				</tr>
			</thead>
			<tbody>
				{ex.props.map((p) => (
					<tr key={p.name}>
						<td>
							<code>{p.name}</code>
							{p.optional ? null : <em className="sm-required"> required</em>}
						</td>
						<td>
							<code className="sm-type">{p.type}</code>
						</td>
						<td>{p.default === undefined ? <span className="sm-muted">—</span> : <code>{JSON.stringify(p.default)}</code>}</td>
						<td>{p.description || <span className="sm-muted">—</span>}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

function UsageBars({ ex }: { ex: Export }) {
	const entries = Object.entries(ex.usage.byArea).sort((a, b) => b[1] - a[1]);
	const max = Math.max(1, ...entries.map(([, n]) => n));
	if (!entries.length) return <p className="sm-muted">Not used anywhere outside its own file.</p>;
	return (
		<div className="sm-usage">
			<p className="sm-lead">
				<strong>{ex.usage.total}</strong> uses in <strong>{ex.usage.files}</strong> files
				{ex.ambiguous ? <span className="sm-muted"> · another file exports the same name, so counts may include both</span> : null}
			</p>
			{entries.map(([area, n]) => (
				<div key={area} className="sm-bar-row">
					<span className="sm-bar-label">{area}</span>
					<span className="sm-bar">
						<span style={{ width: `${(n / max) * 100}%` }} />
					</span>
					<span className="sm-bar-n">{n}</span>
				</div>
			))}
			<details className="sm-details">
				<summary>Files</summary>
				<ul className="sm-list">
					{ex.usage.locations.map((l) => (
						<li key={l.file}>
							<code>{l.file}</code> <span className="sm-muted">×{l.count}</span>
						</li>
					))}
				</ul>
			</details>
		</div>
	);
}

function Relation({ files }: { files: string[] }) {
	if (!files.length) return <p className="sm-muted">None</p>;
	return (
		<div className="sm-chips">
			{files.map((f) => {
				const c = componentByFile.get(f);
				return (
					<button key={f} type="button" className="sm-link-chip" onClick={() => c && navigate(`/c/${c.id}`)}>
						{c?.title ?? f}
					</button>
				);
			})}
		</div>
	);
}

export function ComponentPage({ component }: { component: Component }) {
	const [exIndex, setExIndex] = useState(0);
	const ex = component.exports[exIndex] ?? component.exports[0];
	const [values, setValues] = useState<Record<string, unknown>>({});
	const [text, setText] = useState(ex.name);
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		setExIndex(0);
	}, [component.id]);
	useEffect(() => {
		setValues({});
		setText(ex.name);
	}, [ex.name]);

	const code = useMemo(() => snippet(ex, values, text), [ex, values, text]);
	const variantCount = ex.props.filter((p) => p.control === "select").reduce((s, p) => s + p.values.length, 0);

	return (
		<article className="sm-page">
			<header className="sm-page-head">
				<span className="sm-eyebrow">
					{component.kind === "pattern" ? "Pattern" : "Component"} · {component.group}
				</span>
				<h1>{component.title}</h1>
				{ex.description ? <p className="sm-desc">{ex.description}</p> : null}
				<div className="sm-chips">
					<Chip>{component.usageTotal} uses</Chip>
					{variantCount ? <Chip>{variantCount} variants</Chip> : null}
					{component.hardcoded.length ? <Chip tone="warn">{component.hardcoded.length} hard-coded</Chip> : <Chip tone="ok">no hard-coded values</Chip>}
					<code className="sm-path">{component.file}</code>
				</div>
			</header>

			{component.exports.length > 1 ? (
				<nav className="sm-seg" aria-label="Exports">
					{component.exports.map((e, i) => (
						<button key={e.name} type="button" className={i === exIndex ? "is-active" : ""} onClick={() => setExIndex(i)}>
							{e.name}
						</button>
					))}
				</nav>
			) : null}

			<Section title="Playground" hint="Change any option; the preview is your real component.">
				<div className="sm-playground">
					<Stage big>
						<Render component={component} ex={ex} props={values} text={text} />
					</Stage>
					<Controls
						ex={ex}
						values={values}
						onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))}
						text={text}
						onText={setText}
					/>
				</div>
				<div className="sm-code">
					<code>{code}</code>
					<button
						type="button"
						className="sm-btn"
						onClick={() => {
							navigator.clipboard?.writeText(code);
							setCopied(true);
							setTimeout(() => setCopied(false), 1200);
						}}
					>
						{copied ? "Copied" : "Copy"}
					</button>
				</div>
			</Section>

			<Variants component={component} ex={ex} />

			<Section title="Props">
				<PropsTable ex={ex} />
			</Section>

			<Section title="Tokens" hint="Design tokens this file uses, most used first.">
				{component.tokens.length ? (
					<div className="sm-token-list">
						{component.tokens.map((t) => {
							const token = tokenByName.get(t.name);
							return (
								<button key={t.name} type="button" className="sm-token-row" onClick={() => navigate(`/token/${t.name}`)}>
									{token ? <Swatch token={token} small /> : null}
									<code>{token?.cssVar ?? t.name}</code>
									<span className="sm-muted">×{t.count}</span>
								</button>
							);
						})}
					</div>
				) : (
					<p className="sm-muted">This file uses no design tokens directly.</p>
				)}
			</Section>

			<Section title="States" hint="Interaction and state styles declared in the code.">
				{component.states.length ? (
					<table className="sm-table">
						<tbody>
							{component.states.map((s) => (
								<tr key={s.state}>
									<td>
										<code>{s.state}</code>
									</td>
									<td className="sm-classes">{s.classes.join("  ")}</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<p className="sm-muted">No hover, focus or disabled styles in this file.</p>
				)}
			</Section>

			<Section title="Hard-coded values" hint="Values that bypass the tokens.">
				{component.hardcoded.length ? (
					<table className="sm-table">
						<tbody>
							{component.hardcoded.map((h) => (
								<tr key={`${h.line}-${h.match}`}>
									<td className="sm-nowrap">Line {h.line}</td>
									<td>
										<Chip tone="warn">{h.label}</Chip>
									</td>
									<td>
										<code>{h.match}</code>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<p className="sm-muted">Clean. Everything goes through the tokens.</p>
				)}
			</Section>

			<Section title="Relations">
				<div className="sm-two">
					<div>
						<h3 className="sm-h3">Built from</h3>
						<Relation files={component.imports} />
					</div>
					<div>
						<h3 className="sm-h3">Used inside</h3>
						<Relation files={component.importedBy} />
					</div>
				</div>
				{component.external.length ? (
					<p className="sm-muted sm-gap">Packages: {component.external.join(", ")}</p>
				) : null}
			</Section>

			<Section title="Usage" hint="Where this component appears in the product.">
				<UsageBars ex={ex} />
			</Section>
		</article>
	);
}
