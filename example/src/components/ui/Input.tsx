import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** A text field with its label, an optional hint and an error. */
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
	label: string;
	/** What the field accepts, shown under it. */
	hint?: string;
	error?: string;
}

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
	const fieldId = id ?? label.toLowerCase().replace(/\s+/g, "-");
	return (
		<label htmlFor={fieldId} className="flex w-72 flex-col gap-1.5">
			<span className="text-body font-medium text-ink">{label}</span>
			<input
				id={fieldId}
				className={cn(
					"h-10 rounded-md border bg-surface px-3 text-body text-ink placeholder:text-ink-faint",
					"focus:border-sky focus:outline-none focus:ring-3 focus:ring-sky/15 disabled:bg-canvas",
					error ? "border-ember" : "border-line-strong",
					className,
				)}
				aria-invalid={Boolean(error)}
				{...props}
			/>
			{error ? <span className="text-caption text-ember">{error}</span> : hint ? <span className="text-caption text-ink-muted">{hint}</span> : null}
		</label>
	);
}
