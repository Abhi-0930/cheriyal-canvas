import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function BannersPage() {
  return (
    <ModuleScaffold
      section="Website"
      title="Banners"
      description="Configure hero sliders and seasonal exhibition announcements for the customer storefront."
      plannedItems={[
        "Hero banner image & CTA link",
        "Schedule active exhibition dates",
        "Desktop & mobile preview crops",
      ]}
    />
  );
}
