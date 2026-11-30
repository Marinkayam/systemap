import { useEffect, useMemo, useState } from "react";
import data from "virtual:systemap/data";
import { ComponentPage } from "./pages/component-page";
import { FOUNDATIONS, FoundationPage, TokenPage, foundationTokens } from "./pages/foundations";
import { Health, Overview } from "./pages/overview";
import type { Component } from "./types";
import { StageProvider, StageToolbar, navigate } from "./ui";

function useRoute() {
	const read = () => decodeURIComponent(window.location.hash.replace(/^#/, "")) || "/";
	const [route, setRoute] = useState(read);
	useEffect(() => {
		const on = () => {
			setRoute(read());
			document.querySelector(".sm-main")?.scrollTo({ top: 0 });
		};
		window.addEventListener("hashchange", on);
		return () => window.removeEventListener("hashchange", on);
	}, []);
	return route;
}

function groupBy(list: Component[]) {
	const map = new Map<string, Component[]>();
	for (const c of list) map.set(c.group, [...(map.get(c.group) ?? []), c]);
	return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function NavItem({ to, route, label, count, warn }: { to: string; route: string; label: string; count?: number; warn?: boolean }) {
	return (
		<a href={`#${to}`} className={`sm-nav-item${route === to ? " is-active" : ""}`}>
			<span className="sm-nav-label">{label}</span>
			{warn ? <span className="sm-dot" title="Has hard-coded values" /> : null}
			{count !== undefined ? <span className="sm-nav-count">{count}</span> : null}
		</a>
	);
}

function NavGroup({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
	return (
		<details className="sm-nav-group" open={defaultOpen}>
			<summary>{title}</summary>
			<div className="sm-nav-items">{children}</div>
		</details>
	);
}

function Sidebar({ route }: { route: string }) {
	const [query, setQuery] = useState("");
	const q = query.trim().toLowerCase();
	const match = (c: Component) => !q || c.title.toLowerCase().includes(q) || c.exports.some((e) => e.name.toLowerCase().includes(q)) || c.file.toLowerCase().includes(q);
	const components = useMemo(() => data.components.filter((c) => c.kind === "component" && match(c)), [q]);
	const patterns = useMemo(() => data.components.filter((c) => c.kind === "pattern" && match(c)), [q]);
	const tokens = q ? data.tokens.filter((t) => t.name.includes(q)).slice(0, 12) : [];

	return (
		<aside className="sm-sidebar">
			<a href="#/" className="sm-brand">
				<span className="sm-logo" aria-hidden="true">
					<i />
					<i />
					<i />
				</span>
				<span>
					<strong>{data.project}</strong>
					<small>systemap</small>
				</span>
			</a>
			<input className="sm-search" placeholder="Search components and tokens" value={query} onChange={(e) => setQuery(e.target.value)} />
			<nav className="sm-nav">
				{!q ? (
					<>
						<NavItem to="/" route={route} label="Overview" />
						<NavItem to="/health" route={route} label="Health" count={data.health.score} />
						<NavGroup title="Foundations">
							{FOUNDATIONS.filter((f) => foundationTokens(f.id).length).map((f) => (
								<NavItem key={f.id} to={`/f/${f.id}`} route={route} label={f.title} count={foundationTokens(f.id).length} />
							))}
						</NavGroup>
					</>
				) : null}
				{tokens.length ? (
					<NavGroup title="Tokens">
						{tokens.map((t) => (
							<NavItem key={t.name} to={`/token/${t.name}`} route={route} label={t.cssVar} />
						))}
					</NavGroup>
				) : null}
				<NavGroup title={`Components · ${components.length}`}>
					{groupBy(components).map(([group, list]) => (
						<div key={group} className="sm-nav-sub">
							<span className="sm-nav-subtitle">{group}</span>
							{list.map((c) => (
								<NavItem key={c.id} to={`/c/${c.id}`} route={route} label={c.title} warn={c.hardcoded.length > 0} />
							))}
						</div>
					))}
				</NavGroup>
				{patterns.length ? (
					<NavGroup title={`Patterns · ${patterns.length}`}>
						{patterns.map((c) => (
							<NavItem key={c.id} to={`/c/${c.id}`} route={route} label={c.title} warn={c.hardcoded.length > 0} />
						))}
					</NavGroup>
				) : null}
			</nav>
		</aside>
	);
}

export function App() {
	const route = useRoute();
	let page;
	if (route.startsWith("/c/")) {
		const c = data.components.find((x) => x.id === route.slice(3));
		page = c ? <ComponentPage key={c.id} component={c} /> : <p className="sm-muted">Component not found.</p>;
	} else if (route.startsWith("/f/")) page = <FoundationPage id={route.slice(3)} />;
	else if (route.startsWith("/token/")) page = <TokenPage name={route.slice(7)} />;
	else if (route === "/health") page = <Health />;
	else page = <Overview />;

	return (
		<StageProvider>
			<div className="sm-app">
				<Sidebar route={route} />
				<main className="sm-main">
					<div className="sm-topbar">
						<button type="button" className="sm-btn is-ghost" onClick={() => navigate("/")}>
							{data.project}
						</button>
						<StageToolbar />
					</div>
					{page}
				</main>
			</div>
		</StageProvider>
	);
}
