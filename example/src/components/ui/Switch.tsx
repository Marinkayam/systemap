/** An on/off setting that applies at once. */
export function Switch({ checked = false, label, disabled }: { checked?: boolean; label: string; disabled?: boolean }) {
	return (
		<label className="inline-flex items-center gap-3 text-body text-ink">
			<span
				role="switch"
				aria-checked={checked}
				aria-disabled={disabled}
				className={`relative h-6 w-10 rounded-pill transition-colors ${checked ? "bg-moss" : "bg-line-strong"} ${disabled ? "opacity-50" : ""}`}
			>
				<span className={`absolute top-0.5 size-5 rounded-pill bg-surface shadow-raised transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
			</span>
			{label}
		</label>
	);
}
