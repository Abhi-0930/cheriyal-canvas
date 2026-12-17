import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function ReviewsPage() {
  return (
    <ModuleScaffold
      section="Customers"
      title="Reviews"
      description="Moderate collector reviews and artwork ratings before displaying them on the storefront."
      plannedItems={[
        "Verified-buyer badge check",
        "Approve or hide reviews",
        "Average rating per painting",
      ]}
    />
  );
}
