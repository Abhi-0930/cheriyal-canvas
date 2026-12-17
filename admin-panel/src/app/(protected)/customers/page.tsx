import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AllCustomersPage() {
  return (
    <ModuleScaffold
      section="Customers"
      title="All Customers"
      description="View registered storefront collectors from the separated users table and their order history."
      plannedItems={[
        "Customer directory backed by users table",
        "Order count & lifetime spend",
        "Account active / disable governance",
      ]}
    />
  );
}
