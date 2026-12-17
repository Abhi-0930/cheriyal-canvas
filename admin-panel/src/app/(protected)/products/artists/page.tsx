import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function ArtistsPage() {
  return (
    <ModuleScaffold
      section="Products"
      title="Artists"
      description="Showcase the Cheriyal Nakashi artisans behind each scroll painting and mask."
      plannedItems={[
        "Artisan profile, bio & village lineage",
        "GI-craft certification details",
        "Link artworks directly to their creator",
      ]}
    />
  );
}
