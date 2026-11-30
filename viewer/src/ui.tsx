// The library's own small kit. Neutral on purpose: the project's design system is the colour.
import { createContext, type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import data from "virtual:systemap/data";
import type { Token } from "./types";

export const href = (to: string) => `#${to}`;
export const navigate = (to: string) => {
	window.location.hash = to;
};

/* 16px outline icons, 1.5 stroke, one set. */
const paths: Record<string, ReactNode> = {
	overview: (
		<>
			<rect x="3" y="3" width="7" height="9" rx="1.5" />
			<rect x="14" y="3" width="7" height="5" rx="1.5" />
			<rect x="14" y="12" width="7" height="9" rx="1.5" />
			<rect x="3" y="16" width="7" height="5" rx="1.5" />
		</>
	),
	health: <path d="M3 12h4l3-8 4 16 3-8h4" />,
	color: (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 3a9 9 0 0 0 0 18" fill="currentColor" stroke="none" opacity=".35" />
		</>
	),
	type: <path d="M4 7V5h16v2M9 19h6M12 5v14" />,
	radius: <path d="M4 20v-8a8 8 0 0 1 8-8h8" />,
	shadow: (
		<>
			<rect x="3" y="3" width="14" height="14" rx="2" />
			<path d="M21 7v12a2 2 0 0 1-2 2H7" />
		</>
	),
	spacing: <path d="M4 4v16M20 4v16M8 12h8M8 12l2-2M8 12l2 2M16 12l-2-2M16 12l-2 2" />,
	motion: <path d="M3 18c6 0 6-12 12-12h6" />,
	other: (
		<>
			<circle cx="5" cy="12" r="1" />
			<circle cx="12" cy="12" r="1" />
			<circle cx="19" cy="12" r="1" />
		</>
	),
	component: (
		<>
			<path d="M12 2.5 17 7.5 12 12.5 7 7.5z" />
			<path d="M12 11.5 17 16.5 12 21.5 7 16.5z" />
		</>
	),
	pattern: (
		<>
			<rect x="3" y="3" width="18" height="6" rx="1.5" />
			<rect x="3" y="13" width="8" height="8" rx="1.5" />
			<rect x="15" y="13" width="6" height="8" rx="1.5" />
		</>
	),
	search: (
		<>
			<circle cx="11" cy="11" r="7" />
			<path d="m20 20-3.5-3.5" />
		</>
	),
	chevron: <path d="m6 9 6 6 6-6" />,
	menu: <path d="M4 6h16M4 12h16M4 18h16" />,
	copy: (
		<>
			<rect x="9" y="9" width="12" height="12" rx="2" />
			<path d="M5 15V5a2 2 0 0 1 2-2h10" />
		</>
	),
	check: <path d="m5 12 5 5 9-10" />,
	external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
	reset: <path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4" />,
	arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
	right: <path d="m9 6 6 6-6 6" />,
};

export function Icon({ name, size = 16 }: { name: keyof typeof paths | string; size?: number }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.5}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{paths[name] ?? paths.other}
		</svg>
	);
}

export function Pill({ children, tone }: { children: ReactNode; tone?: "warn" | "ok" }) {
	return <span className={`sm-pill${tone ? ` is-${tone}` : ""}`}>{children}</span>;
}

export function PageHeader({
	crumbs,
	title,
	status,
	lede,
	meta,
	actions,
	display,
}: {
	crumbs?: { label: string; to?: string }[];
	title: ReactNode;
	status?: ReactNode;
	lede?: ReactNode;
	meta?: ReactNode;
	actions?: ReactNode;
	display?: boolean;
}) {
	return (
		<header>
			{crumbs?.length ? (
				<nav className="sm-crumbs" aria-label="Breadcrumb">
					{crumbs.map((c, i) => (
						<span key={c.label} className="sm-crumbs">
							{c.to ? <a href={href(c.to)}>{c.label}</a> : <span>{c.label}</span>}
							{i < crumbs.length - 1 ? <span aria-hidden="true">/</span> : null}
						</span>
					))}
				</nav>
			) : null}
			<div className="sm-title-row">
				<div className="sm-title-main">
					<div className="sm-title-line">
						<h1 className={`sm-h1${display ? " is-display" : ""}`}>{title}</h1>
						{status}
					</div>
					{lede ? <p className="sm-lede">{lede}</p> : null}
					{meta ? <div className="sm-meta">{meta}</div> : null}
				</div>
				{actions ? <div className="sm-actions">{actions}</div> : null}
			</div>
		</header>
	);
}

export function Tabs<T extends string>({
	tabs,
	value,
	onChange,
}: {
	tabs: { id: T; label: string; count?: number }[];
	value: T;
	onChange: (id: T) => void;
}) {
	const list = useRef<HTMLDivElement>(null);
	const [bar, setBar] = useState({ x: 0, w: 0 });
	useLayoutEffect(() => {
		const el = list.current?.querySelector<HTMLElement>(".sm-tab.is-active");
		if (el) setBar({ x: el.offsetLeft, w: el.offsetWidth });
	}, [value, tabs.length]);
	return (
		<div className="sm-tabs" role="tablist" ref={list}>
			{tabs.map((t) => (
				<button
					key={t.id}
					type="button"
					role="tab"
					aria-selected={value === t.id}
					className={`sm-tab${value === t.id ? " is-active" : ""}`}
					onClick={() => onChange(t.id)}
				>
					{t.label}
					{t.count !== undefined ? <span className="sm-tab-count">{t.count}</span> : null}
				</button>
			))}
			<span className="sm-tab-indicator" style={{ width: bar.w, transform: `translateX(${bar.x}px)` }} />
		</div>
	);
}

/** A number that counts up from zero when it first appears. */
export function CountUp({ value, duration = 900 }: { value: number; duration?: number }) {
	const [shown, setShown] = useState(0);
	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setShown(value);
			return;
		}
		let raf = 0;
		const start = performance.now();
		const tick = (now: number) => {
			const t = Math.min(1, (now - start) / duration);
			const eased = 1 - (1 - t) ** 4;
			setShown(Math.round(value * eased));
			if (t < 1) raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, [value, duration]);
	return <>{shown.toLocaleString("en-US")}</>;
}

export function Section({ title, note, aside, children }: { title: string; note?: ReactNode; aside?: ReactNode; children: ReactNode }) {
	return (
		<section className="sm-section">
			<div className="sm-section-head">
				<div>
					<h2>{title}</h2>
					{note ? <p>{note}</p> : null}
				</div>
				{aside ? <span className="sm-aside">{aside}</span> : null}
			</div>
			{children}
		</section>
	);
}

export function Panel({
	title,
	note,
	action,
	children,
	foot,
}: {
	title?: string;
	note?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	foot?: ReactNode;
}) {
	return (
		<section className="sm-panel">
			{title ? (
				<div className="sm-panel-head">
					<div>
						<h2>{title}</h2>
						{note ? <p>{note}</p> : null}
					</div>
					{action}
				</div>
			) : null}
			{children}
			{foot ? <div className="sm-panel-foot">{foot}</div> : null}
		</section>
	);
}

/* Stage settings are shared across the app: background and direction. */
type Surface = "white" | "grid" | "dark";
const StageContext = createContext<{
	surface: Surface;
	dir: "ltr" | "rtl";
	setSurface: (s: Surface) => void;
	setDir: (d: "ltr" | "rtl") => void;
}>({ surface: "grid", dir: "ltr", setSurface: () => {}, setDir: () => {} });

export function StageProvider({ children }: { children: ReactNode }) {
	const [surface, setSurface] = useState<Surface>("grid");
	const [dir, setDir] = useState<"ltr" | "rtl">(data.dir);
	return <StageContext.Provider value={{ surface, dir, setSurface, setDir }}>{children}</StageContext.Provider>;
}

export function StageTools() {
	const ctx = useContext(StageContext);
	return (
		<div className="sm-play-tools">
			<div className="sm-seg" role="group" aria-label="Background">
				{(["white", "grid", "dark"] as const).map((s) => (
					<button key={s} type="button" className={ctx.surface === s ? "is-active" : ""} onClick={() => ctx.setSurface(s)}>
						{s === "white" ? "White" : s === "grid" ? "Grid" : "Dark"}
					</button>
				))}
			</div>
			<div className="sm-seg" role="group" aria-label="Direction">
				{(["ltr", "rtl"] as const).map((d) => (
					<button key={d} type="button" className={ctx.dir === d ? "is-active" : ""} onClick={() => ctx.setDir(d)}>
						{d.toUpperCase()}
					</button>
				))}
			</div>
		</div>
	);
}

/** Where a component renders. The project's own styles apply inside. */
export function Stage({ children, variant }: { children: ReactNode; variant?: "big" | "cell" }) {
	const ctx = useContext(StageContext);
	return (
		<div className={`sm-stage is-${ctx.surface}${variant ? ` is-${variant}` : ""}`} dir={ctx.dir}>
			{children}
		</div>
	);
}

export function tokenValue(token: Token) {
	return token.resolved.includes("var(") ? `var(${token.cssVar})` : token.resolved;
}

/** Draws a token: colour fill, radius corner, shadow, or type sample. */
export function Swatch({ token, small }: { token: Token; small?: boolean }) {
	const value = tokenValue(token);
	const cls = `sm-swatch${small ? " is-small" : ""}`;
	if (token.kind === "color") return <span className={cls} style={{ background: value }} />;
	if (token.kind === "radius") return <span className={`${cls} is-radius`} style={{ borderTopLeftRadius: value }} />;
	if (token.kind === "shadow") return <span className={`${cls} is-shadow`} style={{ boxShadow: value }} />;
	if (token.kind === "font") return <span className={`${cls} is-type`} style={{ fontFamily: value }}>Aa</span>;
	if (token.kind === "text") return <span className={`${cls} is-type`}>{small ? "T" : "Aa"}</span>;
	return <span className={`${cls} is-other`} />;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
