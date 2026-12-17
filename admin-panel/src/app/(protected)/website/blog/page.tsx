import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function BlogPage() {
  return (
    <ModuleScaffold
      section="Website"
      title="Blog"
      description="Publish articles on Cheriyal Nakashi history, natural pigment making, and care guides."
      plannedItems={[
        "Rich article editor & cover image",
        "Draft / Published workflow",
        "Tagging by art form & exhibition",
      ]}
    />
  );
}
