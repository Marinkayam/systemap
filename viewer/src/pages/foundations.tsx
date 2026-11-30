import data from "virtual:systemap/data";
import type { Token } from "../types";
import { Chip, Section, Swatch, navigate } from "../ui";

export const FOUNDATIONS: { id: string; title: string; kinds: string[]; hint: string }[] = [
	{ id: "colors", title: "Colors", kinds: ["color"], hint: "Every colour token, grouped by family." },
	{ id: "typography", title: "Typography", kinds: ["font", "text", "font-weight", "leading", "tracking"], hint: "Type families and the type scale." },
	{ id: "radius", title: "Radius", kinds: ["radius"], hint: "Corner radii." },
	{ id: "shadows", title: "Shadows", kinds: ["shadow"], hint: "Elevation." },
	{ id: "spacing", title: "Spacing & size", kinds: ["spacing", "size", "container", "breakpoint"], hint: "Spacing, sizes and breakpoints." },
	{ id: "motion", title: "Motion & effects", kinds: ["motion", "effect"], hint: "Easing, duration and effects." },
	{ id: "other", title: "Other tokens", kinds: ["other"], hint: "Variables that don't fit a category." },
];

export const foundationTokens = (id: string) => {
	const f = FOUNDATIONS.find((x) => x.id === id);
	return f ? data.tokens.filter((t) => f.kinds.includes(t.kind)) : [];
};

function family(t: Token) {
	return t.short.split("-")[0];
}

function UsedBadge({ t }: { t: Token }) {
	return t.uses === 0 ? <Chip tone="warn">unused</Chip> : <span className="sm-muted">used {t.uses}×</span>;
}

function ColorCard({ t }: { t: Token }) {
	return (
		<button type="button" className="sm-color" onClick={() => navigate(`/token/${t.name}`)}>
			<Swatch token={t} />
			<span className="sm-color-name">{t.short}</span>
			<code className="sm-muted">{t.alias ? `→ ${t.alias.replace(/^--/, "")}` : t.value}</code>
			<UsedBadge t={t} />
		</button>
	);
}

function TypeRow({ t }: { t: Token }) {
	const value = t.resolved.includes("var(") ? `var(${t.cssVar})` : t.resolved;
	const style = t.kind === "font" ? { fontFamily: value } : t.kind === "text" ? { fontSize: value } : t.kind === "font-weight" ? { fontWeight: value } : {};
	return (
		<button type="button" className="sm-type-row" onClick={() => navigate(`/token/${t.name}`)}>
			<span className="sm-type-sample" style={style}>
				{t.kind === "font" ? "Ag — The quick brown fox jumps over the lazy dog" : "The quick brown fox"}
			</span>
			<span className="sm-type-meta">
				<code>{t.cssVar}</code>
				<span className="sm-muted">{t.value}</span>
				<UsedBadge t={t} />
			</span>
		</button>
	);
}

function TokenTable({ tokens }: { tokens: Token[] }) {
	return (
		<table className="sm-table">
			<thead>
				<tr>
					<th />
					<th>Token</th>
					<th>Value</th>
					<th>Used</th>
					<th>Note</th>
				</tr>
			</thead>
			<tbody>
				{tokens.map((t) => (
					<tr key={t.name} className="sm-click" onClick={() => navigate(`/token/${t.name}`)}>
						<td>
							<Swatch token={t} small />
						</td>
						<td>
							<code>{t.cssVar}</code>
						</td>
						<td>
							<code className="sm-muted">{t.value}</code>
						</td>
						<td>
							<UsedBadge t={t} />
						</td>
						<td className="sm-muted">{t.note}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

export function FoundationPage({ id }: { id: string }) {
	const f = FOUNDATIONS.find((x) => x.id === id);
	const tokens = foundationTokens(id);
	if (!f) return null;

	let body;
	if (id === "colors") {
		const families = new Map<string, Token[]>();
		for (const t of tokens) families.set(family(t), [...(families.get(family(t)) ?? []), t]);
		body = [...families.entries()].map(([name, list]) => (
			<Section key={name} title={name}>
				<div className="sm-color-grid">
					{list.map((t) => (
						<ColorCard key={t.name} t={t} />
					))}
				</div>
			</Section>
		));
	} else if (id === "typography") {
		body = (["font", "text", "font-weight", "leading", "tracking"] as const)
			.map((kind) => ({ kind, list: tokens.filter((t) => t.kind === kind) }))
			.filter((g) => g.list.length)
			.map(({ kind, list }) => (
				<Section key={kind} title={{ font: "Families", text: "Type scale", "font-weight": "Weights", leading: "Line heights", tracking: "Letter spacing" }[kind]}>
					{kind === "font" || kind === "text" || kind === "font-weight" ? (
						<div className="sm-type-list">
							{list.map((t) => (
								<TypeRow key={t.name} t={t} />
							))}
						</div>
					) : (
						<TokenTable tokens={list} />
					)}
				</Section>
			));
	} else if (id === "radius" || id === "shadows") {
		body = (
			<div className="sm-tile-grid">
				{tokens.map((t) => (
					<button key={t.name} type="button" className="sm-tile" onClick={() => navigate(`/token/${t.name}`)}>
						<Swatch token={t} />
						<code>{t.short}</code>
						<span className="sm-muted">{t.value}</span>
						<UsedBadge t={t} />
					</button>
				))}
			</div>
		);
	} else {
		body = <TokenTable tokens={tokens} />;
	}

	return (
		<article className="sm-page">
			<header className="sm-page-head">
				<span className="sm-eyebrow">Foundations</span>
				<h1>{f.title}</h1>
				<p className="sm-desc">
					{f.hint} {tokens.length} tokens from <code>{data.css.join(", ")}</code>.
				</p>
			</header>
			{tokens.length ? body : <p className="sm-muted">No tokens of this kind.</p>}
		</article>
	);
}

export function TokenPage({ name }: { name: string }) {
	const t = data.tokens.find((x) => x.name === name);
	if (!t) return <p className="sm-muted">Token not found.</p>;
	const users = data.components.filter((c) => t.usedBy.includes(c.file));
	return (
		<article className="sm-page">
			<header className="sm-page-head">
				<span className="sm-eyebrow">Token · {t.kind}</span>
				<h1>{t.cssVar}</h1>
				{t.note ? <p className="sm-desc">{t.note}</p> : null}
			</header>
			<div className="sm-token-hero">
				<Swatch token={t} />
				<dl className="sm-dl">
					<dt>Value</dt>
					<dd>
						<code>{t.value}</code>
					</dd>
					{t.alias ? (
						<>
							<dt>Resolves to</dt>
							<dd>
								<code>{t.resolved}</code>
							</dd>
						</>
					) : null}
					<dt>Defined in</dt>
					<dd>
						<code>{t.source}</code>
					</dd>
					<dt>Used</dt>
					<dd>{t.uses} times across the project</dd>
				</dl>
			</div>
			{t.modes.length ? (
				<Section title="Modes" hint="Other values under themes or data attributes.">
					<table className="sm-table">
						<tbody>
							{t.modes.map((m) => (
								<tr key={m.selector}>
									<td>
										<code>{m.selector}</code>
									</td>
									<td>
										<code>{m.value}</code>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</Section>
			) : null}
			<Section title="Components using it">
				{users.length ? (
					<div className="sm-chips">
						{users.map((c) => (
							<button key={c.id} type="button" className="sm-link-chip" onClick={() => navigate(`/c/${c.id}`)}>
								{c.title}
							</button>
						))}
					</div>
				) : (
					<p className="sm-muted">No component in the library uses it directly.</p>
				)}
			</Section>
		</article>
	);
}
