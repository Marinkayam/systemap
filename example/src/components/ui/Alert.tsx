import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A message about the whole screen or a section of it. */
export function Alert({ tone = "info", title, children }: { tone?: "info" | "success" | "warning" | "danger"; title: string; children?: ReactNode }) {
	const tones = {
		info: "bg-sky-soft text-sky border-sky/20",
		success: "bg-moss-soft text-moss-deep border-moss/20",
		warning: "bg-amber-soft text-amber border-amber/20",
		danger: "bg-ember-soft text-ember border-ember/20",
	};
	return (
		<div role="status" className={cn("flex w-96 flex-col gap-1 rounded-md border px-4 py-3", tones[tone])}>
			<strong className="text-body font-semibold">{title}</strong>
			{children ? <p className="text-body text-ink-muted">{children}</p> : null}
		</div>
	);
}
