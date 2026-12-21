import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/products/ProductGrid";
import { EmptyState } from "@/components/shared/EmptyState";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SiteShell } from "@/components/site/SiteShell";
import { fetchStorefront } from "@/lib/utils/storefront";
import type { ProductSummary } from "@/types/catalog";

type PageProps = { params: Promise<{ slug: string }> };
type Collection = { name: string; description?: string; items: ProductSummary[] };

const loadCollection = async (slug: string) =>
  (await fetchStorefront<Collection>(`/api/collections/${encodeURIComponent(slug)}`)).data;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const collection = await loadCollection((await params).slug);
  return { title: `${collection?.name ?? "Collection not found"} | Coremont` };
}

export default async function CollectionPage({ params }: PageProps) {
  const collection = await loadCollection((await params).slug);
  if (!collection) notFound();

  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-6xl space-y-8 px-6 py-10">
        <SectionHeading
          eyebrow="Collection"
          title={collection.name}
          description={collection.description}
        />
        {collection.items.length ? (
          <ProductGrid products={collection.items} />
        ) : (
          <EmptyState title="Nothing here yet" description="This collection has no products." />
        )}
      </div>
    </SiteShell>
  );
}
