import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function WebsiteHomePage() {
  return (
    <ModuleScaffold
      section="Website"
      title="Home Page"
      description="Curate featured Cheriyal collections, artisan story highlights, and storefront layout sections."
      plannedItems={[
        "Featured paintings & mask spotlight",
        "Cheriyal heritage storytelling block",
        "Section visibility & ordering",
      ]}
    />
  );
}
