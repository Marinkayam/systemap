import { cn } from "@/lib/cn";

/** Switches between views of the same object. */
export function Tabs({ items, value, onChange }: { items: { id: string; label: string }[]; value: string; onChange?: (id: string) => void }) {
	return (
		<div role="tablist" className="flex gap-6 border-b border-line">
			{items.map((item) => (
				<button
					key={item.id}
					type="button"
					role="tab"
					aria-selected={item.id === value}
					onClick={() => onChange?.(item.id)}
					className={cn(
						"-mb-px h-10 border-b-2 text-body font-medium",
						item.id === value ? "border-moss text-ink" : "border-transparent text-ink-muted hover:text-ink",
					)}
				>
					{item.label}
				</button>
			))}
		</div>
	);
}
