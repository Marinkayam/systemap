/** How far along something is, from 0 to 100. */
export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "warning" | "danger" }) {
	const fill = { brand: "bg-moss", warning: "bg-amber", danger: "bg-ember" }[tone];
	return (
		<div className="h-2 w-64 overflow-hidden rounded-pill bg-line" role="progressbar" aria-valuenow={value}>
			<div className={`h-full rounded-pill ${fill}`} style={{ width: `${value}%` }} />
		</div>
	);
}
