import { ModuleScaffold } from "@/components/ModuleScaffold";

export default function AllProductsPage() {
  return (
    <ModuleScaffold
      section="Products"
      title="All Products"
      description="Manage original Cheriyal scroll paintings, framed works, and traditional Nakashi masks."
      plannedItems={[
        "Search & filter by category, artist, and stock",
        "1-of-1 original vs limited-edition flags",
        "Quick stock & price updates",
        "Artwork dimensions, cloth medium & GI tags",
        "High-res image gallery management",
        "Real-time low-stock WebSocket triggers",
      ]}
    />
  );
}
