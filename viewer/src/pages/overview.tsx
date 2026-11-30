import { useState } from "react";
import data from "virtual:systemap/data";
import { CountUp, Icon, PageHeader, Panel, Pill, Section, href, plural, tokenValue } from "../ui";
import { FOUNDATIONS, foundationTokens } from "./foundations";
import type { Component } from "../types";

const components = data.components.filter((c) => c.kind === "component");
const patterns = data.components.filter((c) => c.kind === "pattern");
const withHardcoded = [...data.components].filter((c) => c.hardcoded.length).sort((a, b) => b.hardcoded.length - a.hardcoded.length);
const unusedTokens = data.tokens.filter((t) => t.uses === 0);
const unusedComponents = data.components.filter((c) => c.usageTotal === 0);
const h = data.health;

function HealthPill() {
	return <Pill tone={h.score >= 80 ? "ok" : "warn"}>Health {h.score}/100</Pill>;
}

function Kpis({ items }: { items: { label: string; value: React.ReactNode; note?: string; warn?: boolean; to?: string }[] }) {
	return (
		<div className="sm-kpis">
			{items.map((k) => {
				const body = (
					<>
						<span className="sm-kpi-label">
							{k.label}
							{k.to ? <Icon name="arrow" size={14} /> : null}
						</span>
						<span className="sm-kpi-value">{typeof k.value === "number" ? <CountUp value={k.value} /> : k.value}</span>
						{k.note ? <span className={`sm-kpi-note${k.warn ? " is-warn" : ""}`}>{k.note}</span> : null}
					</>
				);
				return k.to ? (
					<a key={k.label} className="sm-kpi" href={href(k.to)}>
						{body}
					</a>
				) : (
					<div key={k.label} className="sm-kpi">
						{body}
					</div>
				);
			})}
		</div>
	);
}

function Finding() {
	const worst = withHardcoded[0];
	if (!worst) return null;
	return (
		<div className="sm-finding">
			<span className="sm-finding-dot" aria-hidden="true" />
			<span>
				<strong>{worst.title}</strong> carries {worst.hardcoded.length} of the {h.hardcoded} hard-coded values, more than any other component.
			</span>
			<a className="sm-btn is-small" href={href(`/c/${worst.id}`)}>
				Review {worst.title}
				<span className="sm-btn-arrow">
					<Icon name="arrow" size={14} />
				</span>
			</a>
		</div>
	);
}

function Palette() {
	const colors = data.tokens.filter((t) => t.kind === "color" && !t.alias);
	if (!colors.length) return null;
	return (
		<Section title="Palette" note="Every raw colour in the system. Hover to widen one, click to open it." aside={`${plural(colors.length, "colour")} · ${data.css[0] ?? "your CSS"}`}>
			<div className="sm-palette">
				{colors.map((t, i) => (
					<a
						key={t.name}
						href={href(`/token/${t.name}`)}
						title={`${t.cssVar} ${t.value}`}
						aria-label={t.cssVar}
						style={{ background: tokenValue(t), ["--i" as string]: i }}
					/>
				))}
			</div>
		</Section>
	);
}

function UsesBar({ c, max, i }: { c: Component; max: number; i: number }) {
	return (
		<span className="sm-bar">
			<span style={{ width: `${(c.usageTotal / max) * 100}%`, ["--i" as string]: i }} />
		</span>
	);
}

export function Overview() {
	const top = [...data.components].sort((a, b) => b.usageTotal - a.usageTotal).slice(0, 9);
	const max = Math.max(1, top[0]?.usageTotal ?? 1);
	return (
		<article className="sm-enter">
			<PageHeader
				display
				title={data.project}
				status={<HealthPill />}
				lede={
					<>
						Built from <code>{data.componentDirs.join(", ")}</code>
						{data.css.length ? (
							<>
								{" "}
								with tokens from <code>{data.css.join(", ")}</code>
							</>
						) : null}
						. {plural(h.scannedFiles, "file")} read in {(data.ms / 1000).toFixed(1)} s.
					</>
				}
				actions={
					<a className="sm-btn is-primary" href={href("/health")}>
						Open health report
					</a>
				}
			/>
			<Finding />
			<Kpis
				items={[
					{ label: "Components", value: components.length, note: patterns.length ? `plus ${plural(patterns.length, "pattern")}` : "no patterns yet" },
					{ label: "Tokens", value: data.tokens.length, note: unusedTokens.length ? `${unusedTokens.length} never used` : "all in use", warn: unusedTokens.length > 0, to: "/f/colors" },
					{ label: "Hard-coded values", value: h.hardcoded, note: `in ${plural(withHardcoded.length, "component")}`, warn: h.hardcoded > 0, to: "/health" },
					{
						label: "Health",
						value: (
							<>
								{h.score}
								<small>/100</small>
							</>
						),
						note: "drift lowers the score",
						to: "/health",
					},
				]}
			/>
			<Palette />
			<div className="sm-row-2 sm-section-gap">
				<Panel title="Most used" note="How often each component is rendered in the product">
					<table className="sm-table">
						<thead>
							<tr>
								<th>Component</th>
								<th className="sm-hide-phone" style={{ width: "34%" }} />
								<th className="is-num">Uses</th>
								<th className="is-num sm-hide-phone">Hard-coded</th>
							</tr>
						</thead>
						<tbody>
							{top.map((c, i) => (
								<tr key={c.id} className="is-link" onClick={() => (window.location.hash = `/c/${c.id}`)}>
									<td>
										<a href={href(`/c/${c.id}`)} className="sm-row-link">
											{c.title}
										</a>
										<span className="sm-sub">{c.group}</span>
									</td>
									<td className="sm-hide-phone">
										<UsesBar c={c} max={max} i={i} />
									</td>
									<td className="is-num">{c.usageTotal.toLocaleString("en-US")}</td>
									<td className={`is-num sm-hide-phone${c.hardcoded.length ? "" : " is-dim"}`}>{c.hardcoded.length || "0"}</td>
								</tr>
							))}
						</tbody>
					</table>
				</Panel>
				<div className="sm-stack">
					<Panel title="Needs attention" foot={<a href={href("/health")}>Full health report <Icon name="arrow" size={14} /></a>}>
						<div className="sm-list">
							{withHardcoded.slice(0, 4).map((c) => (
								<a key={c.id} className="sm-list-row" href={href(`/c/${c.id}`)}>
									<span className="sm-grow">{c.title}</span>
									<span className="sm-muted sm-num">{plural(c.hardcoded.length, "value")}</span>
									<span className="sm-go"><Icon name="right" size={14} /></span>
								</a>
							))}
							{!withHardcoded.length ? <p className="sm-empty">Nothing. Every component uses tokens only.</p> : null}
						</div>
					</Panel>
					<Panel title="Foundations">
						<div className="sm-list">
							{FOUNDATIONS.filter((f) => foundationTokens(f.id).length).map((f) => (
								<a key={f.id} className="sm-list-row" href={href(`/f/${f.id}`)}>
									<Icon name={f.icon} />
									<span className="sm-grow">{f.title}</span>
									<span className="sm-muted sm-num">{plural(foundationTokens(f.id).length, "token")}</span>
									<span className="sm-go"><Icon name="right" size={14} /></span>
								</a>
							))}
						</div>
					</Panel>
				</div>
			</div>
		</article>
	);
}

export function Health() {
	const [allTokens, setAllTokens] = useState(false);
	const byRule = new Map<string, number>();
	for (const c of withHardcoded) for (const f of c.hardcoded) byRule.set(f.label, (byRule.get(f.label) ?? 0) + 1);
	const breakdown = [...byRule.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v} ${k.toLowerCase()}${v === 1 ? "" : "s"}`).join(" · ");
	const shownTokens = allTokens ? unusedTokens : unusedTokens.slice(0, 8);

	return (
		<article className="sm-enter">
			<PageHeader
				crumbs={[{ label: data.project, to: "/" }, { label: "Health" }]}
				title="Health"
				status={<HealthPill />}
				lede="The score starts at 100 and drops for values that bypass the tokens, tokens nobody uses and components nobody renders."
			/>
			<Kpis
				items={[
					{ label: "Hard-coded values", value: h.hardcoded, note: `in ${plural(withHardcoded.length, "component")}`, warn: h.hardcoded > 0 },
					{ label: "Unused tokens", value: h.unusedTokens, note: `of ${data.tokens.length} defined`, warn: h.unusedTokens > 0 },
					{ label: "Unused components", value: h.unusedComponents, note: `of ${data.components.length} in the library` },
				]}
			/>

			<Section title="Hard-coded values" note="Values written straight into a component instead of taken from a token." aside={breakdown}>
				<Panel>
					{withHardcoded.length ? (
						<table className="sm-table">
							<thead>
								<tr>
									<th>Component</th>
									<th className="is-num">Values</th>
									<th className="sm-hide-phone">Examples</th>
								</tr>
							</thead>
							<tbody>
								{withHardcoded.map((c) => (
									<tr key={c.id} className="is-link" onClick={() => (window.location.hash = `/c/${c.id}`)}>
										<td>
											<a href={href(`/c/${c.id}`)} className="sm-row-link">
												{c.title}
											</a>
											<span className="sm-sub">{c.file}</span>
										</td>
										<td className="is-num is-tight">{c.hardcoded.length}</td>
										<td className="sm-hide-phone">
											<span className="sm-chips">
												{[...new Set(c.hardcoded.map((f) => f.match))].slice(0, 3).map((m) => (
													<span key={m} className="sm-match">
														{m.length > 28 ? `${m.slice(0, 28)}…` : m}
													</span>
												))}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<p className="sm-empty">None. Every colour, size and space comes from a token.</p>
					)}
				</Panel>
			</Section>

			<div className="sm-row-even sm-section-gap">
				<Panel
					title="Unused tokens"
					note="Defined in CSS, used nowhere in the project"
					foot={
						unusedTokens.length > 8 ? (
							<>
								<span>{allTokens ? `All ${unusedTokens.length}` : `8 of ${unusedTokens.length}`}</span>
								<a href={href("/health")} onClick={(e) => (e.preventDefault(), setAllTokens(!allTokens))}>
									{allTokens ? "Show fewer" : "Show all"}
								</a>
							</>
						) : undefined
					}
				>
					{unusedTokens.length ? (
						<div className="sm-list">
							{shownTokens.map((t) => (
								<a key={t.name} className="sm-list-row" href={href(`/token/${t.name}`)}>
									<span className="sm-grow sm-mono" style={{ fontSize: 13 }}>
										{t.cssVar}
									</span>
									<span className="sm-muted sm-mono" style={{ fontSize: 12 }}>
										{t.value.length > 22 ? `${t.value.slice(0, 22)}…` : t.value}
									</span>
								</a>
							))}
						</div>
					) : (
						<p className="sm-empty">Every token is in use.</p>
					)}
				</Panel>
				<Panel title="Unused components" note="Exported, never rendered in the product">
					{unusedComponents.length ? (
						<div className="sm-list">
							{unusedComponents.map((c) => (
								<a key={c.id} className="sm-list-row" href={href(`/c/${c.id}`)}>
									<span className="sm-grow">{c.title}</span>
									<span className="sm-muted sm-mono" style={{ fontSize: 12 }}>
										{c.file.split("/").pop()}
									</span>
								</a>
							))}
						</div>
					) : (
						<p className="sm-empty">Every component is rendered somewhere in the product.</p>
					)}
				</Panel>
			</div>
		</article>
	);
}
