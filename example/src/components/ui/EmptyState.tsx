import { Button } from "./Button";
import { Card } from "./Card";

/** What a list shows before it has anything in it, with the one action that fills it. */
export function EmptyState({ title, description, action }: { title: string; description: string; action: string }) {
	return (
		<Card padding="lg">
			<div className="flex w-80 flex-col items-start gap-3">
				<strong className="text-title font-semibold text-ink">{title}</strong>
				<p className="text-body text-ink-muted">{description}</p>
				<Button size="sm">{action}</Button>
			</div>
		</Card>
	);
}
