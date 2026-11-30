declare module "virtual:systemap/data" {
	import type { Inventory } from "./types";
	const data: Inventory;
	export default data;
}
declare module "virtual:systemap/components" {
	export const loaders: Record<string, () => Promise<Record<string, unknown>>>;
}
declare module "virtual:systemap/project-css";
