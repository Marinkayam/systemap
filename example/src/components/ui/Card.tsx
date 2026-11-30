import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A surface that groups related content. */
export function Card({ padding = "md", raised, children }: { padding?: "sm" | "md" | "lg"; raised?: boolean; children: ReactNode }) {
	const pad = { sm: "p-3", md: "p-5", lg: "p-8" }[padding];
	return <div className={cn("rounded-lg border border-line bg-surface", pad, raised && "shadow-raised")}>{children}</div>;
}
