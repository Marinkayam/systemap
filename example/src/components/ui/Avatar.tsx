/** A person's initials, or their photo when there is one. */
export function Avatar({ name, src, size = "md" }: { name: string; src?: string; size?: "sm" | "md" | "lg" }) {
	const px = { sm: "size-7 text-[11px]", md: "size-9 text-[13px]", lg: "size-12 text-[17px]" }[size];
	const initials = name
		.split(" ")
		.map((p) => p[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();
	return src ? (
		<img src={src} alt={name} className={`${px} rounded-pill object-cover`} />
	) : (
		<span className={`${px} inline-flex items-center justify-center rounded-pill bg-[#dfe7f1] font-semibold text-sky`}>{initials}</span>
	);
}
