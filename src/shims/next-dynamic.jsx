// Stand-in for next/dynamic: React.lazy with an optional loading fallback.
import { lazy, Suspense } from "react";

export default function dynamic(loader, options = {}) {
	const Lazy = lazy(async () => {
		const mod = await loader();
		return { default: mod.default ?? mod };
	});
	return function Dynamic(props) {
		const Loading = options.loading;
		return (
			<Suspense fallback={Loading ? <Loading /> : null}>
				<Lazy {...props} />
			</Suspense>
		);
	};
}
