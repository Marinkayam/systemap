import { useEffect, useMemo, useRef, useState } from "react";
import data from "virtual:systemap/data";
import { ComponentPage } from "./pages/component-page";
import { FOUNDATIONS, FoundationPage, TokenPage, foundationTokens } from "./pages/foundations";
import { Health, Overview } from "./pages/overview";
import type { Component } from "./types";
import { Icon, StageProvider, href, navigate } from "./ui";

function useRoute() {
	const read = () => decodeURIComponent(window.location.hash.replace(/^#/, "")) || "/";
	const [route, setRoute] = useState(read);
	useEffect(() => {
		const on = () => {
			setRoute(read());
			document.querySelector(".sm-scroll")?.scrollTo({ top: 0 });
		};
		window.addEventListener("hashchange", on);
		return () => window.removeEventListener("hashchange", on);
	}, []);
	return route;
}

const components = data.components.filter((c) => c.kind === "component");
const patterns = data.components.filter((c) => c.kind === "pattern");

function groupBy(list: Component[]) {
	const map = new Map<string, Component[]>();
	for (const c of list) map.set(c.group, [...(map.get(c.group) ?? []), c]);
	return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function NavItem({ to, route, label, icon, flag }: { to: string; route: string; label: string; icon?: string; flag?: boolean }) {
	const active = route === to;
	return (
		<a href={href(to)} className={`sm-nav-item${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
			{icon ? <Icon name={icon} /> : null}
			<span className="sm-nav-label">{label}</span>
			{flag ? <span className="sm-nav-flag" title="Has hard-coded values" /> : null}
		</a>
	);
}

function NavGroup({ title, children, meta }: { title: string; children: React.ReactNode; meta?: string }) {
	const [open, setOpen] = useState(true);
	return (
		<div className={`sm-nav-group${open ? "" : " is-closed"}`}>
			<button type="button" className="sm-nav-heading" aria-expanded={open} onClick={() => setOpen(!open)}>
				<span>
					{title}
					{meta ? <span className="sm-nav-meta"> · {meta}</span> : null}
				</span>
				<Icon name="chevron" size={14} />
			</button>
			<div className="sm-nav-items">{children}</div>
		</div>
	);
}

function Sidebar({ route }: { route: string }) {
	return (
		<aside className="sm-sidebar" aria-label="Library">
			<a href={href("/")} className="sm-brand">
				<span className="sm-mark" aria-hidden="true">
					<i />
					<i />
					<i />
				</span>
				systemap
			</a>
			<div className="sm-scope">
				<strong>{data.project}</strong>
				<span className="sm-live">Live from {data.componentDirs.length > 1 ? `${data.componentDirs.length} folders` : data.componentDirs[0]}</span>
			</div>
			<nav className="sm-nav">
				<div className="sm-nav-group">
					<NavItem to="/" route={route} label="Overview" icon="overview" />
					<NavItem to="/health" route={route} label="Health" icon="health" />
				</div>
				<NavGroup title="Foundations">
					{FOUNDATIONS.filter((f) => foundationTokens(f.id).length).map((f) => (
						<NavItem key={f.id} to={`/f/${f.id}`} route={route} label={f.title} icon={f.icon} />
					))}
				</NavGroup>
				<NavGroup title="Components" meta={String(components.length)}>
					{groupBy(components).map(([group, list]) => (
						<div key={group} className="sm-nav-items">
							<span className="sm-nav-sub">{group}</span>
							{list.map((c) => (
								<NavItem key={c.id} to={`/c/${c.id}`} route={route} label={c.title} flag={c.hardcoded.length > 0} />
							))}
						</div>
					))}
				</NavGroup>
				{patterns.length ? (
					<NavGroup title="Patterns" meta={String(patterns.length)}>
						{patterns.map((c) => (
							<NavItem key={c.id} to={`/c/${c.id}`} route={route} label={c.title} flag={c.hardcoded.length > 0} />
						))}
					</NavGroup>
				) : null}
			</nav>
		</aside>
	);
}

type Result = { to: string; label: string; kind: string };

function Search() {
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState(false);
	const [index, setIndex] = useState(0);
	const input = useRef<HTMLInputElement>(null);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				input.current?.focus();
				setOpen(true);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	const results = useMemo<Result[]>(() => {
		const q = query.trim().toLowerCase();
		if (!q) return [];
		const out: Result[] = [];
		for (const c of data.components) {
			const names = [c.title, ...c.exports.map((e) => e.name)];
			const hit = names.find((n) => n.toLowerCase().includes(q));
			if (hit) out.push({ to: `/c/${c.id}`, label: hit === c.title ? c.title : `${hit} · ${c.title}`, kind: c.kind === "pattern" ? "Pattern" : "Component" });
		}
		for (const t of data.tokens) if (t.name.includes(q)) out.push({ to: `/token/${t.name}`, label: t.cssVar, kind: "Token" });
		return out.slice(0, 12);
	}, [query]);

	const go = (r: Result) => {
		navigate(r.to);
		setQuery("");
		setOpen(false);
		input.current?.blur();
	};

	return (
		<div className="sm-search">
			<label className="sm-search-field">
				<Icon name="search" />
				<span className="sm-sr">Search</span>
				<input
					ref={input}
					value={query}
					placeholder="Search components and tokens"
					onChange={(e) => {
						setQuery(e.target.value);
						setOpen(true);
						setIndex(0);
					}}
					onFocus={() => setOpen(true)}
					onBlur={() => setTimeout(() => setOpen(false), 120)}
					onKeyDown={(e) => {
						if (e.key === "ArrowDown") setIndex((i) => Math.min(i + 1, results.length - 1));
						else if (e.key === "ArrowUp") setIndex((i) => Math.max(i - 1, 0));
						else if (e.key === "Enter" && results[index]) go(results[index]);
						else if (e.key === "Escape") input.current?.blur();
					}}
					role="combobox"
					aria-expanded={open && Boolean(query)}
					aria-controls="sm-results"
				/>
				<kbd className="sm-kbd">⌘K</kbd>
			</label>
			{open && query ? (
				<div className="sm-results" id="sm-results" role="listbox">
					{results.length ? (
						results.map((r, i) => (
							<button
								key={r.to}
								type="button"
								role="option"
								aria-selected={i === index}
								className={`sm-result${i === index ? " is-active" : ""}`}
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => go(r)}
							>
								<Icon name={r.kind === "Token" ? "color" : r.kind === "Pattern" ? "pattern" : "component"} />
								{r.label}
								<span className="sm-result-kind">{r.kind}</span>
							</button>
						))
					) : (
						<p className="sm-results-empty">Nothing matches “{query}”.</p>
					)}
				</div>
			) : null}
		</div>
	);
}

function ago(iso: string) {
	const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
	if (s < 60) return "just now";
	if (s < 3600) return `${Math.round(s / 60)} min ago`;
	return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function App() {
	const route = useRoute();
	const [menu, setMenu] = useState(false);
	const [, tick] = useState(0);
	useEffect(() => {
		setMenu(false);
	}, [route]);
	useEffect(() => {
		const t = setInterval(() => tick((n) => n + 1), 30000);
		return () => clearInterval(t);
	}, []);

	let page;
	if (route.startsWith("/c/")) {
		const c = data.components.find((x) => x.id === route.slice(3));
		page = c ? <ComponentPage key={c.id} component={c} /> : <p className="sm-empty">This component is no longer in the library.</p>;
	} else if (route.startsWith("/f/")) page = <FoundationPage key={route} id={route.slice(3)} />;
	else if (route.startsWith("/token/")) page = <TokenPage key={route} name={route.slice(7)} />;
	else if (route === "/health") page = <Health />;
	else page = <Overview />;

	return (
		<StageProvider>
			<div className={`sm-app${menu ? " is-menu-open" : ""}`}>
				<Sidebar route={route} />
				<header className="sm-topbar">
					<div>
						<button type="button" className="sm-btn is-quiet is-icon sm-menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}>
							<Icon name="menu" />
						</button>
					</div>
					<Search />
					<div className="sm-topbar-right">
						<span className="sm-live">Scanned {ago(data.scannedAt)}</span>
					</div>
				</header>
				{menu ? <button type="button" className="sm-sr" onClick={() => setMenu(false)}>Close menu</button> : null}
				<main className="sm-sheet" onClick={() => menu && setMenu(false)}>
					<div className="sm-scroll">
						<div className="sm-page" key={route}>
							{page}
						</div>
					</div>
				</main>
			</div>
		</StageProvider>
	);
}
