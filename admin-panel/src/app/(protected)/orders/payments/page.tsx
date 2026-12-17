import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function PaymentsPage() {
  return (
    <ModuleScaffold
      section="Orders"
      title="Payments"
      description="Track verified payment statuses, COD collections, and refund records."
      plannedItems={[
        "Verified payment & webhook signature status",
        "Transaction reference & settlement date",
        "Refund audit trail",
      ]}
    />
  );
}
