import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A short status next to a value. Never above a heading. */
export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "success" | "warning" | "danger" | "info"; children: ReactNode }) {
	const tones = {
		neutral: "bg-canvas text-ink-muted border border-line",
		success: "bg-moss-soft text-moss-deep",
		warning: "bg-amber-soft text-amber",
		danger: "bg-ember-soft text-ember",
		info: "bg-sky-soft text-sky",
	};
	return <span className={cn("inline-flex h-6 items-center rounded-pill px-2.5 text-caption font-medium", tones[tone])}>{children}</span>;
}
