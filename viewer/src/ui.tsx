// The library's own small kit. Neutral on purpose, so your design system is the star.
import type { ReactNode } from "react";
import { createContext, useContext, useState } from "react";
import data from "virtual:systemap/data";
import type { Token } from "./types";

export const navigate = (to: string) => {
	window.location.hash = to;
};

export function Chip({ children, tone }: { children: ReactNode; tone?: "warn" | "ok" }) {
	return <span className={`sm-chip${tone ? ` is-${tone}` : ""}`}>{children}</span>;
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
	return (
		<section className="sm-section">
			<div className="sm-section-head">
				<h2>{title}</h2>
				{hint ? <p className="sm-muted">{hint}</p> : null}
			</div>
			{children}
		</section>
	);
}

type Surface = "light" | "tint" | "dark";
const StageContext = createContext<{
	surface: Surface;
	dir: "ltr" | "rtl";
	setSurface: (s: Surface) => void;
	setDir: (d: "ltr" | "rtl") => void;
} | null>(null);

export function StageProvider({ children }: { children: ReactNode }) {
	const [surface, setSurface] = useState<Surface>("light");
	const [dir, setDir] = useState<"ltr" | "rtl">(data.dir);
	return <StageContext.Provider value={{ surface, dir, setSurface, setDir }}>{children}</StageContext.Provider>;
}

export function StageToolbar() {
	const ctx = useContext(StageContext);
	if (!ctx) return null;
	return (
		<div className="sm-toolbar" aria-label="Preview settings">
			<div className="sm-seg is-small">
				{(["light", "tint", "dark"] as const).map((s) => (
					<button key={s} type="button" className={ctx.surface === s ? "is-active" : ""} onClick={() => ctx.setSurface(s)}>
						{s === "light" ? "White" : s === "tint" ? "Tint" : "Dark"}
					</button>
				))}
			</div>
			<div className="sm-seg is-small">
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
export function Stage({ children, big }: { children: ReactNode; big?: boolean }) {
	const ctx = useContext(StageContext);
	return (
		<div className={`sm-stage is-${ctx?.surface ?? "light"}${big ? " is-big" : ""}`} dir={ctx?.dir ?? "ltr"}>
			{children}
		</div>
	);
}

/** Draws a token: colour fill, radius corner, shadow, or type sample. */
export function Swatch({ token, small }: { token: Token; small?: boolean }) {
	const value = token.resolved.includes("var(") ? `var(${token.cssVar})` : token.resolved;
	const cls = `sm-swatch${small ? " is-small" : ""}`;
	if (token.kind === "color") return <span className={cls} style={{ background: value }} />;
	if (token.kind === "radius") return <span className={`${cls} is-radius`} style={{ borderRadius: value }} />;
	if (token.kind === "shadow") return <span className={`${cls} is-shadow`} style={{ boxShadow: value }} />;
	if (token.kind === "font") return <span className={`${cls} is-type`} style={{ fontFamily: value }}>Aa</span>;
	if (token.kind === "text") return <span className={`${cls} is-type`}>{small ? "T" : "Aa"}</span>;
	return <span className={`${cls} is-other`} />;
}
