import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AllOrdersPage() {
  return (
    <ModuleScaffold
      section="Orders"
      title="All Orders"
      description="Monitor incoming collector orders and update fulfillment statuses in real time."
      plannedItems={[
        "Pending, Processing, Shipped & Delivered workflow",
        "Live new-order WebSocket alerts",
        "Shipping address & courier tracking ID",
      ]}
    />
  );
}
