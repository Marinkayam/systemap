import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Progress } from "@/components/ui/Progress";
import { Spinner } from "@/components/ui/Spinner";

const projects = [
	{ name: "Harbor redesign", status: "On track", progress: 72 },
	{ name: "Checkout flow", status: "At risk", progress: 41 },
	{ name: "Help centre", status: "On track", progress: 88 },
];

export function Projects({ loading }: { loading?: boolean }) {
	if (loading) return <Spinner size="md" />;
	if (!projects.length) return <EmptyState title="No projects yet" description="Projects you create or join show up here." action="Create a project" />;
	return (
		<main className="grid grid-cols-3 gap-4 p-8">
			{projects.map((p) => (
				<Card key={p.name} raised>
					<div className="flex flex-col gap-3">
						<strong>{p.name}</strong>
						<Badge tone={p.status === "At risk" ? "warning" : "success"}>{p.status}</Badge>
						<Progress value={p.progress} tone={p.status === "At risk" ? "warning" : "brand"} />
						<Button variant="secondary" size="sm" block>
							View
						</Button>
					</div>
				</Card>
			))}
		</main>
	);
}
