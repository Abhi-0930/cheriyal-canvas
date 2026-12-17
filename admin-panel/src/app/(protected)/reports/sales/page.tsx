import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function SalesReportsPage() {
  return (
    <ModuleScaffold
      section="Reports"
      title="Sales Reports"
      description="Analyze revenue trends, order volume, and average order value across time windows."
      plannedItems={[
        "Daily, weekly, and monthly revenue breakdown",
        "Payment method split & refund rate",
        "CSV export for studio accounting",
      ]}
    />
  );
}
