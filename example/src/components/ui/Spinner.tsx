/** A small busy indicator that inherits the text colour. */
export function Spinner({ size = "sm" }: { size?: "sm" | "md" }) {
	const px = size === "sm" ? "size-4" : "size-6";
	return <span className={`${px} inline-block animate-spin rounded-pill border-2 border-current border-r-transparent`} aria-label="Loading" />;
}
