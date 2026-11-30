import data from "virtual:systemap/data";
import { Chip, Section, navigate } from "../ui";
import { FOUNDATIONS, foundationTokens } from "./foundations";

const components = data.components.filter((c) => c.kind === "component");
const patterns = data.components.filter((c) => c.kind === "pattern");

function Stat({ value, label, to, tone }: { value: number | string; label: string; to: string; tone?: "warn" }) {
	return (
		<button type="button" className="sm-stat" onClick={() => navigate(to)}>
			<span className={`sm-stat-value${tone ? ` is-${tone}` : ""}`}>{value}</span>
			<span className="sm-muted">{label}</span>
		</button>
	);
}

export function Overview() {
	const top = [...data.components].sort((a, b) => b.usageTotal - a.usageTotal).slice(0, 8);
	return (
		<article className="sm-page">
			<header className="sm-page-head">
				<span className="sm-eyebrow">Design system</span>
				<h1>{data.project}</h1>
				<p className="sm-desc">
					Built from your code: <code>{data.componentDirs.join(", ")}</code> and <code>{data.css.join(", ") || "no token files"}</code>. Scanned{" "}
					{data.health.scannedFiles} files in {data.ms} ms.
				</p>
			</header>
			<div className="sm-stats">
				<Stat value={data.tokens.length} label="Tokens" to="/f/colors" />
				<Stat value={components.length} label="Components" to={components[0] ? `/c/${components[0].id}` : "/"} />
				<Stat value={patterns.length} label="Patterns" to={patterns[0] ? `/c/${patterns[0].id}` : "/"} />
				<Stat value={`${data.health.score}/100`} label="Health" to="/health" tone={data.health.score < 70 ? "warn" : undefined} />
			</div>

			<Section title="Foundations">
				<div className="sm-card-grid">
					{FOUNDATIONS.filter((f) => foundationTokens(f.id).length).map((f) => (
						<button key={f.id} type="button" className="sm-card" onClick={() => navigate(`/f/${f.id}`)}>
							<strong>{f.title}</strong>
							<span className="sm-muted">{foundationTokens(f.id).length} tokens</span>
						</button>
					))}
				</div>
			</Section>

			<Section title="Most used" hint="The components your product leans on.">
				<div className="sm-card-grid">
					{top.map((c) => (
						<button key={c.id} type="button" className="sm-card" onClick={() => navigate(`/c/${c.id}`)}>
							<strong>{c.title}</strong>
							<span className="sm-muted">
								{c.usageTotal} uses · {c.group}
							</span>
							{c.hardcoded.length ? <Chip tone="warn">{c.hardcoded.length} hard-coded</Chip> : null}
						</button>
					))}
				</div>
			</Section>
		</article>
	);
}

export function Health() {
	const withHardcoded = data.components.filter((c) => c.hardcoded.length).sort((a, b) => b.hardcoded.length - a.hardcoded.length);
	const unusedTokens = data.tokens.filter((t) => t.uses === 0);
	const unusedComponents = data.components.filter((c) => c.usageTotal === 0);
	const byRule = new Map<string, number>();
	for (const c of withHardcoded) for (const h of c.hardcoded) byRule.set(h.label, (byRule.get(h.label) ?? 0) + 1);

	return (
		<article className="sm-page">
			<header className="sm-page-head">
				<span className="sm-eyebrow">Health</span>
				<h1>
					{data.health.score}
					<span className="sm-muted">/100</span>
				</h1>
				<p className="sm-desc">
					Starts at 100 and loses points for values that bypass the tokens, tokens nobody uses, and components nobody uses.
				</p>
			</header>
			<div className="sm-stats">
				<Stat value={data.health.hardcoded} label="Hard-coded values" to="/health" tone={data.health.hardcoded ? "warn" : undefined} />
				<Stat value={data.health.unusedTokens} label="Unused tokens" to="/health" />
				<Stat value={data.health.unusedComponents} label="Unused components" to="/health" />
			</div>

			<Section title="Hard-coded values" hint={[...byRule.entries()].map(([k, v]) => `${k}: ${v}`).join(" · ")}>
				{withHardcoded.length ? (
					<table className="sm-table">
						<thead>
							<tr>
								<th>Component</th>
								<th>Findings</th>
								<th>Examples</th>
							</tr>
						</thead>
						<tbody>
							{withHardcoded.map((c) => (
								<tr key={c.id} className="sm-click" onClick={() => navigate(`/c/${c.id}`)}>
									<td>
										<strong>{c.title}</strong>
										<div className="sm-muted">{c.file}</div>
									</td>
									<td>{c.hardcoded.length}</td>
									<td className="sm-classes">{[...new Set(c.hardcoded.map((h) => h.match))].slice(0, 4).join("  ")}</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<p className="sm-muted">None. Everything goes through the tokens.</p>
				)}
			</Section>

			<Section title="Unused tokens" hint="Defined, but not used anywhere in the project.">
				{unusedTokens.length ? (
					<div className="sm-chips">
						{unusedTokens.map((t) => (
							<button key={t.name} type="button" className="sm-link-chip" onClick={() => navigate(`/token/${t.name}`)}>
								{t.cssVar}
							</button>
						))}
					</div>
				) : (
					<p className="sm-muted">Every token is in use.</p>
				)}
			</Section>

			<Section title="Unused components" hint="Exported from the library, never rendered in the product.">
				{unusedComponents.length ? (
					<div className="sm-chips">
						{unusedComponents.map((c) => (
							<button key={c.id} type="button" className="sm-link-chip" onClick={() => navigate(`/c/${c.id}`)}>
								{c.title}
							</button>
						))}
					</div>
				) : (
					<p className="sm-muted">Every component is used.</p>
				)}
			</Section>
		</article>
	);
}
