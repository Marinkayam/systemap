import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

/** The one action control. Use one primary per screen; secondary and ghost for the rest. */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	/** How loud the action is. */
	variant?: "primary" | "secondary" | "ghost" | "danger";
	size?: "sm" | "md" | "lg";
	/** Shows a spinner and blocks clicks while work is running. */
	loading?: boolean;
	/** Full width, for the main action at the end of a form. */
	block?: boolean;
	icon?: ReactNode;
}

const variants = {
	primary: "bg-ink text-surface hover:bg-ink/85",
	secondary: "border border-line-strong bg-surface text-ink hover:bg-canvas",
	ghost: "text-ink hover:bg-ink/5",
	danger: "bg-ember text-surface hover:bg-ember/90",
};

const sizes = {
	sm: "h-8 px-3 text-caption",
	md: "h-10 px-4 text-body",
	lg: "h-12 px-5 text-lead",
};

export function Button({ variant = "primary", size = "md", loading, block, icon, className, children, disabled, ...props }: ButtonProps) {
	return (
		<button
			type="button"
			className={cn(
				"inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-150 ease-out",
				"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky disabled:cursor-not-allowed disabled:opacity-50",
				variants[variant],
				sizes[size],
				block && "w-full",
				className,
			)}
			disabled={disabled || loading}
			{...props}
		>
			{loading ? <Spinner /> : icon}
			{children}
		</button>
	);
}
