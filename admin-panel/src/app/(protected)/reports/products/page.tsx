import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function ProductReportsPage() {
  return (
    <ModuleScaffold
      section="Reports"
      title="Product Reports"
      description="Review top-selling Cheriyal artworks, low-stock alerts, and category performance."
      plannedItems={[
        "Best-selling paintings & masks ranking",
        "Low-stock & sold-out inventory report",
        "Performance by category and artist",
      ]}
    />
  );
}
