import data from "virtual:systemap/data";
import type { Token } from "../types";
import { PageHeader, Panel, Pill, Section, Swatch, href, plural, tokenValue } from "../ui";

export const FOUNDATIONS: { id: string; title: string; kinds: string[]; lede: string; icon: string }[] = [
	{ id: "colors", title: "Colors", kinds: ["color"], lede: "Every colour token, grouped by family.", icon: "color" },
	{ id: "typography", title: "Typography", kinds: ["font", "text", "font-weight", "leading", "tracking"], lede: "Type families and the type scale.", icon: "type" },
	{ id: "radius", title: "Radius", kinds: ["radius"], lede: "Corner radii, smallest first.", icon: "radius" },
	{ id: "shadows", title: "Shadows", kinds: ["shadow"], lede: "Elevation for what floats.", icon: "shadow" },
	{ id: "spacing", title: "Spacing & size", kinds: ["spacing", "size", "container", "breakpoint"], lede: "Spacing, sizes and breakpoints.", icon: "spacing" },
	{ id: "motion", title: "Motion", kinds: ["motion", "effect"], lede: "Easing, durations and effects.", icon: "motion" },
	{ id: "other", title: "Other tokens", kinds: ["other"], lede: "Variables that fit no category.", icon: "other" },
];

export const foundationTokens = (id: string) => {
	const f = FOUNDATIONS.find((x) => x.id === id);
	return f ? data.tokens.filter((t) => f.kinds.includes(t.kind)) : [];
};

const family = (t: Token) => t.short.split("-")[0];
const remPx = (v: string) => {
	const m = v.match(/^(-?[\d.]+)rem$/);
	return m ? ` · ${Math.round(Number(m[1]) * 16 * 10) / 10}px` : "";
};

function Uses({ t }: { t: Token }) {
	return t.uses === 0 ? <Pill tone="warn">unused</Pill> : <span className="sm-muted sm-num">{plural(t.uses, "use")}</span>;
}

function TypeTable({ tokens }: { tokens: Token[] }) {
	return (
		<Panel>
			<table className="sm-table">
				<thead>
					<tr>
						<th>Sample</th>
						<th>Token</th>
						<th className="is-num">Used</th>
					</tr>
				</thead>
				<tbody>
					{tokens.map((t) => {
						const v = tokenValue(t);
						const style =
							t.kind === "font"
								? { fontFamily: v, fontSize: 22 }
								: t.kind === "text"
									? { fontSize: v }
									: t.kind === "font-weight"
										? { fontWeight: v, fontSize: 20 }
										: t.kind === "leading"
											? { lineHeight: v, fontSize: 14 }
											: { letterSpacing: v, fontSize: 18 };
						return (
							<tr key={t.name} className="is-link" onClick={() => (window.location.hash = `/token/${t.name}`)}>
								<td style={{ maxWidth: 0, width: "58%" }}>
									<span className="sm-type-sample" style={style}>
										{t.kind === "font" ? "Ag The quick brown fox jumps over the lazy dog" : t.kind === "leading" ? "Line height sets the rhythm of a paragraph." : "The quick brown fox"}
									</span>
								</td>
								<td>
									<span className="sm-prop-name">{t.cssVar}</span>
									<span className="sm-sub sm-mono">
										{t.value.length > 46 ? `${t.value.slice(0, 46)}…` : t.value}
										{remPx(t.value)}
									</span>
								</td>
								<td className="is-num is-tight">
									<Uses t={t} />
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</Panel>
	);
}

function TokenTable({ tokens }: { tokens: Token[] }) {
	return (
		<Panel>
			<table className="sm-table">
				<thead>
					<tr>
						<th>Token</th>
						<th>Value</th>
						<th className="sm-hide-phone">Note</th>
						<th className="is-num">Used</th>
					</tr>
				</thead>
				<tbody>
					{tokens.map((t) => (
						<tr key={t.name} className="is-link" onClick={() => (window.location.hash = `/token/${t.name}`)}>
							<td className="is-tight">
								<span className="sm-prop-name">{t.cssVar}</span>
							</td>
							<td>
								<code className="sm-muted">
									{t.value}
									{remPx(t.value)}
								</code>
							</td>
							<td className="is-dim sm-hide-phone">{t.note || "—"}</td>
							<td className="is-num is-tight">
								<Uses t={t} />
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</Panel>
	);
}

export function FoundationPage({ id }: { id: string }) {
	const f = FOUNDATIONS.find((x) => x.id === id);
	const tokens = foundationTokens(id);
	if (!f) return <p className="sm-empty">No such foundation.</p>;
	const unused = tokens.filter((t) => t.uses === 0).length;

	let body;
	if (!tokens.length) body = <p className="sm-empty">No tokens of this kind in {data.css.join(", ") || "the project"}.</p>;
	else if (id === "colors") {
		const families = new Map<string, Token[]>();
		for (const t of tokens) families.set(family(t), [...(families.get(family(t)) ?? []), t]);
		body = (
			<div className="sm-families">
				{[...families.entries()].map(([name, list]) => (
					<section key={name} className="sm-fam">
						<div className="sm-fam-strip">
							{list.map((t) => (
								<a key={t.name} href={href(`/token/${t.name}`)} title={t.cssVar} aria-label={t.cssVar} style={{ background: tokenValue(t) }} />
							))}
						</div>
						<div className="sm-fam-head">
							<h2>{name}</h2>
							<span className="sm-muted sm-num">{plural(list.length, "token")}</span>
						</div>
						<div className="sm-list">
							{list.map((t) => (
								<a key={t.name} className="sm-fam-row" href={href(`/token/${t.name}`)}>
									<Swatch token={t} small />
									<span className="sm-fam-name">
										<span>{t.short}</span>
										<span className="sm-color-value">{t.alias ? `→ ${t.alias.replace(/^--/, "")}` : t.value}</span>
									</span>
									<Uses t={t} />
								</a>
							))}
						</div>
					</section>
				))}
			</div>
		);
	} else if (id === "typography") {
		const groups = (
			[
				["font", "Families"],
				["text", "Type scale"],
				["font-weight", "Weights"],
				["leading", "Line heights"],
				["tracking", "Letter spacing"],
			] as const
		)
			.map(([kind, title]) => ({ title, list: tokens.filter((t) => t.kind === kind) }))
			.filter((g) => g.list.length);
		body = groups.map((g) => (
			<Section key={g.title} title={g.title} aside={plural(g.list.length, "token")}>
				<TypeTable tokens={g.list} />
			</Section>
		));
	} else if (id === "radius" || id === "shadows") {
		body = (
			<div className="sm-tiles">
				{tokens.map((t) => (
					<a key={t.name} className="sm-tile" href={href(`/token/${t.name}`)}>
						<Swatch token={t} />
						<span className="sm-prop-name">{t.short}</span>
						<span className="sm-color-value">
							{t.value}
							{remPx(t.value)}
						</span>
						<Uses t={t} />
					</a>
				))}
			</div>
		);
	} else body = <div className="sm-section-gap"><TokenTable tokens={tokens} /></div>;

	return (
		<article className="sm-enter">
			<PageHeader
				crumbs={[{ label: "Foundations" }, { label: f.title }]}
				title={f.title}
				status={unused ? <Pill tone="warn">{unused} unused</Pill> : null}
				lede={
					<>
						{f.lede} {plural(tokens.length, "token")} from <code>{data.css.join(", ")}</code>.
					</>
				}
			/>
			{body}
		</article>
	);
}

export function TokenPage({ name }: { name: string }) {
	const t = data.tokens.find((x) => x.name === name);
	if (!t) return <p className="sm-empty">This token is no longer defined.</p>;
	const users = data.components.filter((c) => t.usedBy.includes(c.file));
	const f = FOUNDATIONS.find((x) => x.kinds.includes(t.kind));
	return (
		<article className="sm-enter">
			<PageHeader
				crumbs={[{ label: "Foundations" }, { label: f?.title ?? "Tokens", to: f ? `/f/${f.id}` : undefined }, { label: t.short }]}
				title={<span className="sm-mono">{t.cssVar}</span>}
				status={t.uses === 0 ? <Pill tone="warn">unused</Pill> : <Pill>{plural(t.uses, "use")}</Pill>}
				lede={t.note || undefined}
			/>
			<div className="sm-token-hero">
				<Swatch token={t} />
				<dl className="sm-dl">
					<dt>Value</dt>
					<dd>
						<code>
							{t.value}
							{remPx(t.value)}
						</code>
					</dd>
					{t.alias ? (
						<>
							<dt>Resolves to</dt>
							<dd>
								<code>{t.resolved}</code>
							</dd>
						</>
					) : null}
					<dt>Tailwind</dt>
					<dd>{t.theme ? <code>{t.kind === "color" ? `bg-${t.short} · text-${t.short}` : t.kind === "radius" ? `rounded-${t.short}` : t.kind === "text" ? `text-${t.short}` : t.kind === "font" ? `font-${t.short}` : t.kind === "shadow" ? `shadow-${t.short}` : `var(${t.cssVar})`}</code> : <span className="sm-muted">Not a theme token; use var({t.cssVar})</span>}</dd>
					<dt>Defined in</dt>
					<dd>
						<code>{t.source}</code>
					</dd>
					<dt>Used</dt>
					<dd>
						{plural(t.uses, "time")} across the project, in {plural(users.length, "library component")}
					</dd>
				</dl>
			</div>
			{t.modes.length ? (
				<Section title="Modes" note="Other values under a theme or data attribute.">
					<Panel>
						<table className="sm-table">
							<tbody>
								{t.modes.map((m) => (
									<tr key={m.selector}>
										<td className="is-tight">
											<code>{m.selector}</code>
										</td>
										<td>
											<code className="sm-muted">{m.value}</code>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</Panel>
				</Section>
			) : null}
			<Section title="Components using it" aside={users.length ? plural(users.length, "component") : undefined}>
				{users.length ? (
					<div className="sm-chips">
						{users.map((c) => (
							<a key={c.id} className="sm-link-chip" href={href(`/c/${c.id}`)}>
								{c.title}
							</a>
						))}
					</div>
				) : (
					<Panel>
						<p className="sm-empty">No library component uses it directly. It may still be used by pages in the product.</p>
					</Panel>
				)}
			</Section>
		</article>
	);
}
