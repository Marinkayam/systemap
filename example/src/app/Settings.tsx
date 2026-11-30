import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";

export function Settings() {
	return (
		<main className="flex flex-col gap-6 p-8">
			<Tabs items={[{ id: "profile", label: "Profile" }, { id: "team", label: "Team" }, { id: "billing", label: "Billing" }]} value="profile" />
			<Card>
				<div className="flex flex-col gap-4">
					<Input label="Full name" defaultValue="Noa Levi" />
					<Input label="Email" hint="We send receipts here." />
					<Input label="Website" error="Enter a full address, like https://pebble.dev" />
					<Switch label="Weekly summary email" checked />
					<Switch label="Mentions in Slack" />
					<div className="flex gap-2">
						<Button>Save changes</Button>
						<Button variant="secondary">Cancel</Button>
					</div>
				</div>
			</Card>
			<Card>
				<div className="flex items-center justify-between">
					<Alert tone="danger" title="Delete workspace">This removes every project and cannot be undone.</Alert>
					<Button variant="danger">Delete</Button>
				</div>
			</Card>
		</main>
	);
}
