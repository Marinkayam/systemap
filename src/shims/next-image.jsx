// Stand-in for next/image outside Next.js: a plain img.
import { forwardRef } from "react";

const Image = forwardRef(function Image({ src, fill, priority, quality, placeholder, blurDataURL, loader, unoptimized, ...props }, ref) {
	const url = typeof src === "string" ? src : (src?.src ?? "");
	const style = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...props.style } : props.style;
	return <img ref={ref} src={url} alt={props.alt ?? ""} {...props} style={style} />;
});
export default Image;
