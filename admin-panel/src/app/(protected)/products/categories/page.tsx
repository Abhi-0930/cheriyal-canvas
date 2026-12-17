import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function CategoriesPage() {
  return (
    <ModuleScaffold
      section="Products"
      title="Categories"
      description="Organize artwork collections such as Epic Scrolls, Folklore Panels, and Traditional Masks."
      plannedItems={[
        "Create, edit & archive artwork categories",
        "Category cover image & display order",
        "SEO-friendly URL slugs",
      ]}
    />
  );
}
