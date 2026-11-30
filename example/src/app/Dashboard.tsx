import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { StatCard } from "@/components/ui/StatCard";

const team = ["Noa Levi", "Sam Ortiz", "Priya Nair", "Jonas Berg"];

export function Dashboard() {
	return (
		<main className="flex flex-col gap-6 p-8">
			<header className="flex items-center justify-between">
				<h1 className="text-display font-semibold">Projects</h1>
				<Button>New project</Button>
			</header>
			<Alert tone="warning" title="Two invoices are overdue">Pay them before Friday to keep the workspace active.</Alert>
			<div className="flex gap-4">
				<StatCard label="Active projects" value="12" change="+2 this month" trend="up" />
				<StatCard label="Hours logged" value="318" change="−6% vs last month" trend="down" />
				<StatCard label="Open reviews" value="5" change="no change" />
			</div>
			<Card>
				<div className="flex flex-col gap-4">
					{team.map((name, i) => (
						<div key={name} className="flex items-center gap-3">
							<Avatar name={name} size="sm" />
							<span className="flex-1">{name}</span>
							<Badge tone={i === 0 ? "success" : "neutral"}>{i === 0 ? "Owner" : "Member"}</Badge>
							<Progress value={30 + i * 15} />
							<Button variant="ghost" size="sm">Open</Button>
						</div>
					))}
				</div>
			</Card>
		</main>
	);
}
