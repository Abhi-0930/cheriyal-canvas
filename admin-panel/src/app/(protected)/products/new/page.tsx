import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AddProductPage() {
  return (
    <ModuleScaffold
      section="Products"
      title="Add Product"
      description="Create and publish a new Cheriyal painting or traditional mask to the storefront."
      plannedItems={[
        "Title, story narrative & cultural motif",
        "Price in INR, stock quantity & SKU",
        "Category & Nakashi artist assignment",
        "Dimensions, khadi canvas & natural pigments",
        "Multi-image upload with magic-byte checks",
        "Draft or Publish status toggle",
      ]}
    />
  );
}
