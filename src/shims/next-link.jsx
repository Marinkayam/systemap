// Stand-in for next/link outside Next.js: a plain anchor.
import { forwardRef } from "react";

const Link = forwardRef(function Link({ href, prefetch, replace, scroll, shallow, locale, legacyBehavior, passHref, ...props }, ref) {
	const to = typeof href === "string" ? href : (href?.pathname ?? "#");
	return <a ref={ref} href={to} onClick={(e) => e.preventDefault()} {...props} />;
});
export default Link;
