import { type ReactNode, useEffect, useMemo, useState } from "react";
import data from "virtual:systemap/data";
import { Render, baseProps, snippet } from "../preview";
import type { Component, Export, Prop } from "../types";
import { Icon, PageHeader, Panel, Pill, Stage, StageTools, Swatch, Tabs, href, plural, tokenValue } from "../ui";

const tokenByName = new Map(data.tokens.map((t) => [t.name, t]));
const componentByFile = new Map(data.components.map((c) => [c.file, c]));

type Tab = "preview" | "props" | "tokens" | "states" | "usage" | "issues";

const hasChildren = (ex: Export) => ex.acceptsChildren || ex.props.some((p) => p.name === "children");
const firstSentences = (text: string) => {
	const flat = text.replace(/\s+/g, " ").trim();
	if (flat.length <= 220) return flat;
	const cut = flat.slice(0, 220);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(". ") + 1, cut.lastIndexOf(" ")))}…`;
};

/* ── Playground ─────────────────────────────────────────────────── */

function CodeLine({ ex, values, text }: { ex: Export; values: Record<string, unknown>; text: string }) {
	const attrs = Object.entries(values).filter(
		([k, v]) => v !== undefined && v !== false && ex.props.find((p) => p.name === k)?.default !== v,
	);
	const child = hasChildren(ex) ? text : null;
	return (
		<code>
			<span className="sm-code-tag">&lt;{ex.name}</span>
			{attrs.map(([k, v]) => (
				<span key={k}>
					{" "}
					<span className="sm-code-attr">{k}</span>
					{v === true ? null : (
						<>
							=<span className="sm-code-val">{typeof v === "string" ? `"${v}"` : `{${JSON.stringify(v)}}`}</span>
						</>
					)}
				</span>
			))}
			{child ? (
				<>
					<span className="sm-code-tag">&gt;</span>
					{child}
					<span className="sm-code-tag">&lt;/{ex.name}&gt;</span>
				</>
			) : (
				<span className="sm-code-tag"> /&gt;</span>
			)}
		</code>
	);
}

function Control({ prop, value, onChange }: { prop: Prop; value: unknown; onChange: (v: unknown) => void }) {
	const label = (
		<span className="sm-control-label">
			{prop.name}
			{prop.optional ? null : <em>required</em>}
		</span>
	);
	if (prop.control === "boolean") {
		return (
			<label className="sm-control is-inline" title={prop.description}>
				{label}
				<input type="checkbox" className="sm-switch" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
			</label>
		);
	}
	if (prop.control === "select") {
		const current = value ?? prop.default;
		if (prop.values.length <= 6) {
			return (
				<div className="sm-control" title={prop.description}>
					{label}
					<div className="sm-option-chips" role="radiogroup" aria-label={prop.name}>
						{prop.values.map((v) => (
							<button
								key={String(v)}
								type="button"
								role="radio"
								aria-checked={current === v}
								className={current === v ? "is-active" : ""}
								onClick={() => onChange(v)}
							>
								{String(v)}
							</button>
						))}
					</div>
				</div>
			);
		}
		return (
			<label className="sm-control" title={prop.description}>
				{label}
				<select
					className="sm-input"
					value={String(current ?? "")}
					onChange={(e) => onChange(prop.values.find((x) => String(x) === e.target.value))}
				>
					{current === undefined ? <option value="">—</option> : null}
					{prop.values.map((v) => (
						<option key={String(v)} value={String(v)}>
							{String(v)}
						</option>
					))}
				</select>
			</label>
		);
	}
	return (
		<label className="sm-control" title={prop.description}>
			{label}
			<input
				className="sm-input"
				type={prop.control === "number" ? "number" : "text"}
				value={value === undefined || value === null ? "" : String(value)}
				onChange={(e) =>
					onChange(e.target.value === "" ? undefined : prop.control === "number" ? Number(e.target.value) : e.target.value)
				}
			/>
		</label>
	);
}

function Playground({ component, ex }: { component: Component; ex: Export }) {
	const [own, setOwn] = useState<Record<string, unknown>>({});
	const [text, setText] = useState(ex.name);
	const [copied, setCopied] = useState(false);
	const values = { ...baseProps(ex), ...own };
	const controllable = ex.props.filter((p) => ["select", "boolean", "text", "number"].includes(p.control));
	const code = snippet(ex, own, text);
	const changed = Object.keys(own).length > 0 || text !== ex.name;

	return (
		<div className="sm-playground">
			<div className="sm-play-main">
				<div className="sm-play-bar">
					<span>Preview</span>
					<StageTools />
				</div>
				<Stage variant="big">
					<span key={JSON.stringify(own)} className="sm-stage-item">
						<Render component={component} ex={ex} props={own} text={text} />
					</span>
				</Stage>
				<div className="sm-code">
					<CodeLine ex={ex} values={own} text={text} />
					<button
						type="button"
						className="sm-btn is-small"
						onClick={() => {
							navigator.clipboard?.writeText(code);
							setCopied(true);
							setTimeout(() => setCopied(false), 1400);
						}}
					>
						<Icon name={copied ? "check" : "copy"} size={14} />
						{copied ? "Copied" : "Copy"}
					</button>
				</div>
			</div>
			<aside className="sm-controls" aria-label="Props">
				<div className="sm-controls-head">
					Props
					{changed ? (
						<button
							type="button"
							className="sm-btn is-quiet is-small"
							onClick={() => {
								setOwn({});
								setText(ex.name);
							}}
						>
							<Icon name="reset" size={14} />
							Reset
						</button>
					) : null}
				</div>
				<div className="sm-controls-body">
					{hasChildren(ex) ? (
						<label className="sm-control">
							<span className="sm-control-label">children</span>
							<input className="sm-input" value={text} onChange={(e) => setText(e.target.value)} />
						</label>
					) : null}
					{controllable.map((p) => (
						<Control key={p.name} prop={p} value={values[p.name]} onChange={(v) => setOwn((s) => ({ ...s, [p.name]: v }))} />
					))}
					{!controllable.length && !hasChildren(ex) ? (
						<p className="sm-muted">No props to change. It renders the same every time.</p>
					) : null}
				</div>
			</aside>
		</div>
	);
}

/* ── Variants ───────────────────────────────────────────────────── */

function Variants({ component, ex }: { component: Component; ex: Export }) {
	const selects = ex.props.filter((p) => p.control === "select" && p.values.length > 1);
	const booleans = ex.props.filter((p) => p.control === "boolean" && !/^(open|isOpen|visible|show)$/.test(p.name));
	if (!selects.length && !booleans.length) return null;
	const [row, col] = selects;
	const matrix = Boolean(row && col && row.values.length * col.values.length <= 40);
	const rest = matrix ? selects.slice(2) : selects;

	const rows: { key: string; name: ReactNode; hint: string; body: ReactNode }[] = [];
	if (matrix) {
		rows.push({
			key: "matrix",
			name: (
				<>
					{row.name} × {col.name}
				</>
			),
			hint: `${row.values.length * col.values.length} combinations`,
			body: (
				<div className="sm-matrix" style={{ gridTemplateColumns: `auto repeat(${col.values.length}, auto)` }}>
					<span />
					{col.values.map((c) => (
						<span key={String(c)} className="sm-axis">
							{String(c)}
						</span>
					))}
					{row.values.map((r) => (
						<div key={String(r)} className="sm-matrix-row">
							<span className="sm-axis">{String(r)}</span>
							{col.values.map((c) => (
								<div key={String(c)}>
									<Render component={component} ex={ex} props={{ [row.name]: r, [col.name]: c }} compact />
								</div>
							))}
						</div>
					))}
				</div>
			),
		});
	}
	for (const p of rest) {
		rows.push({
			key: p.name,
			name: p.name,
			hint: p.default !== undefined ? `default ${String(p.default)}` : plural(p.values.length, "value"),
			body: <Samples component={component} ex={ex} prop={p} values={p.values} />,
		});
	}
	for (const p of booleans) {
		rows.push({ key: p.name, name: p.name, hint: "on and off", body: <Samples component={component} ex={ex} prop={p} values={[false, true]} /> });
	}

	return (
		<section className="sm-section">
			<div className="sm-section-head">
				<div>
					<h2>Variants</h2>
					<p>Every value of every option, rendered from the source.</p>
				</div>
			</div>
			<div className="sm-panel">
				{rows.map((r) => (
					<div key={r.key} className="sm-variant-row">
						<div className="sm-variant-name">
							{r.name}
							<span>{r.hint}</span>
						</div>
						<Stage variant="cell">{r.body}</Stage>
					</div>
				))}
			</div>
		</section>
	);
}

function Samples({ component, ex, prop, values }: { component: Component; ex: Export; prop: Prop; values: (string | number | boolean)[] }) {
	return (
		<div className="sm-samples">
			{values.map((v) => (
				<div key={String(v)} className="sm-sample">
					<Render component={component} ex={ex} props={{ [prop.name]: v }} compact />
					<span className="sm-caption">{String(v)}</span>
				</div>
			))}
		</div>
	);
}

/* ── Other tabs ─────────────────────────────────────────────────── */

function PropsTab({ ex }: { ex: Export }) {
	if (!ex.props.length) {
		return (
			<Panel>
				<p className="sm-empty">No props of its own. Anything you pass goes to the element it renders.</p>
			</Panel>
		);
	}
	return (
		<Panel>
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
							<td className="is-tight">
								<span className="sm-prop-name">{p.name}</span>
								{p.optional ? null : <span className="sm-sub">required</span>}
							</td>
							<td>
								<span className="sm-type">{p.type}</span>
							</td>
							<td className="is-tight">{p.default === undefined ? <span className="sm-muted">—</span> : <code>{JSON.stringify(p.default)}</code>}</td>
							<td className={p.description ? "" : "is-dim"}>{p.description || "—"}</td>
						</tr>
					))}
				</tbody>
			</table>
		</Panel>
	);
}

function TokensTab({ component }: { component: Component }) {
	if (!component.tokens.length) {
		return (
			<Panel>
				<p className="sm-empty">This file uses no design tokens directly. Its look comes from the components it is built from.</p>
			</Panel>
		);
	}
	return (
		<Panel>
			<table className="sm-table">
				<thead>
					<tr>
						<th>Token</th>
						<th>Value</th>
						<th className="is-num">Uses in this file</th>
					</tr>
				</thead>
				<tbody>
					{component.tokens.map((t) => {
						const token = tokenByName.get(t.name);
						return (
							<tr key={t.name} className="is-link" onClick={() => (window.location.hash = `/token/${t.name}`)}>
								<td>
									<span className="sm-title-line">
										{token ? <Swatch token={token} small /> : null}
										<a href={href(`/token/${t.name}`)} className="sm-prop-name sm-row-link">
											{token?.cssVar ?? t.name}
										</a>
									</span>
								</td>
								<td className="is-dim">
									<code>{token ? (token.alias ? token.value : tokenValue(token)) : "—"}</code>
								</td>
								<td className="is-num">{t.count}</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</Panel>
	);
}

function StatesTab({ component }: { component: Component }) {
	if (!component.states.length) {
		return (
			<Panel>
				<p className="sm-empty">No hover, focus, disabled or data-state styles are declared in this file.</p>
			</Panel>
		);
	}
	return (
		<Panel>
			<table className="sm-table">
				<thead>
					<tr>
						<th>State</th>
						<th>Classes applied</th>
					</tr>
				</thead>
				<tbody>
					{component.states.map((s) => (
						<tr key={s.state}>
							<td className="is-tight">
								<span className="sm-prop-name">{s.state}:</span>
							</td>
							<td className="sm-classes">{s.classes.join("   ")}</td>
						</tr>
					))}
				</tbody>
			</table>
		</Panel>
	);
}

function Relation({ files, empty }: { files: string[]; empty: string }) {
	if (!files.length) return <p className="sm-empty">{empty}</p>;
	return (
		<div className="sm-list">
			{files.map((f) => {
				const c = componentByFile.get(f);
				return (
					<a key={f} className="sm-list-row" href={c ? href(`/c/${c.id}`) : undefined}>
						<Icon name={c?.kind === "pattern" ? "pattern" : "component"} />
						<span className="sm-grow">{c?.title ?? f}</span>
						<span className="sm-muted sm-num">{c ? plural(c.usageTotal, "use") : ""}</span>
						<span className="sm-go">
							<Icon name="right" size={14} />
						</span>
					</a>
				);
			})}
		</div>
	);
}

function UsageTab({ component, ex }: { component: Component; ex: Export }) {
	const areas = Object.entries(ex.usage.byArea).sort((a, b) => b[1] - a[1]);
	const max = Math.max(1, ...areas.map(([, n]) => n));
	return (
		<>
			<div className="sm-row-2">
				<Panel
					title="Where it appears"
					note={ex.usage.total ? `${plural(ex.usage.total, "use")} of <${ex.name}> in ${plural(ex.usage.files, "file")}` : undefined}
				>
					{areas.length ? (
						<table className="sm-table">
							<tbody>
								{areas.slice(0, 10).map(([area, n], i) => (
									<tr key={area}>
										<td>
											<code>{area}</code>
										</td>
										<td style={{ width: "45%" }}>
											<span className="sm-bar">
												<span style={{ width: `${(n / max) * 100}%`, ["--i" as string]: i }} />
											</span>
										</td>
										<td className="is-num is-tight">{n}</td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<p className="sm-empty">Not rendered anywhere outside its own file yet.</p>
					)}
				</Panel>
				<div className="sm-stack">
					<Panel title="Built from">
						<Relation files={component.imports} empty="No other library components." />
					</Panel>
					<Panel title="Used inside">
						<Relation files={component.importedBy} empty="No other library component uses it." />
					</Panel>
				</div>
			</div>
			{ex.ambiguous ? (
				<p className="sm-muted sm-note">
					Another file in the library also exports {ex.name}, so these counts may include both.
				</p>
			) : null}
			{ex.usage.locations.length ? (
				<section className="sm-section">
					<div className="sm-section-head">
						<div>
							<h2>Files</h2>
							<p>{ex.usage.locations.length < ex.usage.files ? `The first ${ex.usage.locations.length} of ${ex.usage.files}.` : "Every file that renders it."}</p>
						</div>
					</div>
					<Panel>
						<table className="sm-table">
							<thead>
								<tr>
									<th>File</th>
									<th className="is-num">Uses</th>
								</tr>
							</thead>
							<tbody>
								{[...ex.usage.locations]
									.sort((a, b) => b.count - a.count)
									.map((l) => (
										<tr key={l.file}>
											<td>
												<code>{l.file}</code>
											</td>
											<td className="is-num">{l.count}</td>
										</tr>
									))}
							</tbody>
						</table>
					</Panel>
				</section>
			) : null}
		</>
	);
}

function IssuesTab({ component }: { component: Component }) {
	if (!component.hardcoded.length) {
		return (
			<Panel>
				<p className="sm-empty">Clean. Every colour, size and space here comes from a token.</p>
			</Panel>
		);
	}
	return (
		<Panel>
			<table className="sm-table">
				<thead>
					<tr>
						<th className="is-num">Line</th>
						<th>Kind</th>
						<th>Value</th>
						<th>Code</th>
					</tr>
				</thead>
				<tbody>
					{component.hardcoded.map((h, i) => (
						<tr key={`${h.line}-${h.match}-${i}`}>
							<td className="is-num is-tight">{h.line}</td>
							<td className="is-tight">{h.label}</td>
							<td className="is-tight">
								<span className="sm-match">{h.match}</span>
							</td>
							<td className="sm-classes">{h.snippet.length > 110 ? `${h.snippet.slice(0, 110)}…` : h.snippet}</td>
						</tr>
					))}
				</tbody>
			</table>
		</Panel>
	);
}

/* ── Page ───────────────────────────────────────────────────────── */

export function ComponentPage({ component }: { component: Component }) {
	const [exIndex, setExIndex] = useState(0);
	const [tab, setTab] = useState<Tab>("preview");
	const ex = component.exports[exIndex] ?? component.exports[0];
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		setTab("preview");
	}, [component.id]);

	const importLine = useMemo(() => {
		const path = component.file.replace(/\.(tsx|jsx)$/, "").replace(/^src\//, "@/");
		return `import { ${ex.name} } from "${path}";`;
	}, [component.file, ex.name]);

	const description = ex.description || component.exports[0].description;
	const kindLabel = component.kind === "pattern" ? "Patterns" : "Components";
	const issues = component.hardcoded.length;

	return (
		<article className="sm-enter">
			<PageHeader
				crumbs={[{ label: kindLabel }, { label: component.group }, { label: component.title }]}
				title={component.title}
				status={issues ? <Pill tone="warn">{plural(issues, "hard-coded value")}</Pill> : <Pill tone="ok">Uses tokens only</Pill>}
				lede={description ? firstSentences(description) : undefined}
				meta={
					<>
						<span>
							<Icon name={component.kind === "pattern" ? "pattern" : "component"} size={14} />
							<code>{component.file}</code>
						</span>
						<span>{plural(component.usageTotal, "use")} in the product</span>
						{component.imports.length ? <span>built from {plural(component.imports.length, "component")}</span> : null}
					</>
				}
				actions={
					<>
						<button
							type="button"
							className="sm-btn"
							onClick={() => {
								navigator.clipboard?.writeText(importLine);
								setCopied(true);
								setTimeout(() => setCopied(false), 1400);
							}}
						>
							<Icon name={copied ? "check" : "copy"} size={14} />
							{copied ? "Copied" : "Copy import"}
						</button>
						<a className="sm-btn is-primary" href={`vscode://file/${data.root}/${component.file}`}>
							Open in editor
							<span className="sm-btn-arrow">
								<Icon name="arrow" size={14} />
							</span>
						</a>
					</>
				}
			/>

			{component.exports.length > 1 ? (
				<div className="sm-title-line sm-exports">
					<span className="sm-muted">Exports</span>
					<div className="sm-seg is-large" role="group" aria-label="Exports">
						{component.exports.map((e, i) => (
							<button key={e.name} type="button" className={i === exIndex ? "is-active" : ""} onClick={() => setExIndex(i)}>
								{e.name}
							</button>
						))}
					</div>
				</div>
			) : null}

			<Tabs<Tab>
				value={tab}
				onChange={setTab}
				tabs={[
					{ id: "preview", label: "Preview" },
					{ id: "props", label: "Props", count: ex.props.length },
					{ id: "tokens", label: "Tokens", count: component.tokens.length },
					{ id: "states", label: "States", count: component.states.length },
					{ id: "usage", label: "Usage", count: ex.usage.total },
					{ id: "issues", label: "Hard-coded", count: issues },
				]}
			/>

			{tab === "preview" ? (
				<div key={`preview-${ex.name}`} className="sm-tab-panel is-flush">
					<Playground key={ex.name} component={component} ex={ex} />
					<Variants component={component} ex={ex} />
				</div>
			) : (
				<div key={tab} className="sm-tab-panel">
					{tab === "props" ? <PropsTab ex={ex} /> : null}
					{tab === "tokens" ? <TokensTab component={component} /> : null}
					{tab === "states" ? <StatesTab component={component} /> : null}
					{tab === "usage" ? <UsageTab component={component} ex={ex} /> : null}
					{tab === "issues" ? <IssuesTab component={component} /> : null}
				</div>
			)}
		</article>
	);
}
