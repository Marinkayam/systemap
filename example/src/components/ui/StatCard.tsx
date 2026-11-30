import { Badge } from "./Badge";
import { Card } from "./Card";

/** One figure with its label and how it changed. */
export function StatCard({ label, value, change, trend = "flat" }: { label: string; value: string; change: string; trend?: "up" | "down" | "flat" }) {
	const tone = trend === "up" ? "success" : trend === "down" ? "danger" : "neutral";
	return (
		<Card>
			<div className="flex w-56 flex-col gap-2">
				<span className="text-caption text-ink-muted">{label}</span>
				<span className="text-display font-semibold tracking-tight text-ink">{value}</span>
				<Badge tone={tone}>{change}</Badge>
			</div>
		</Card>
	);
}
