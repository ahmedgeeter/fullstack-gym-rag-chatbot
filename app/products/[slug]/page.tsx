import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCartSection } from "@/components/products/AddToCartSection";
import { ImageGallery } from "@/components/products/ImageGallery";
import { RatingStars } from "@/components/products/RatingStars";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { SiteShell } from "@/components/site/SiteShell";
import { fetchStorefront } from "@/lib/utils/storefront";
import type { ProductDetail, Review } from "@/types/catalog";

type PageProps = { params: Promise<{ slug: string }> };
type Product = ProductDetail & { reviews: Review[] };

const loadProduct = async (slug: string) =>
  (await fetchStorefront<Product>(`/api/products/${encodeURIComponent(slug)}`)).data;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = await loadProduct((await params).slug);
  return product
    ? { title: `${product.name} | Coremont`, description: product.shortDescription }
    : { title: "Product not found | Coremont" };
}

export default async function ProductPage({ params }: PageProps) {
  const product = await loadProduct((await params).slug);
  if (!product) notFound();

  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-6xl space-y-10 px-6 py-10">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            ...(product.category
              ? [{ label: product.category.name, href: `/shop?category=${product.category.slug}` }]
              : []),
            { label: product.name },
          ]}
        />
        <div className="grid gap-10 lg:grid-cols-2">
          <ImageGallery images={product.images} productName={product.name} />
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-muted">
                {product.brand?.name}
              </p>
              <h1 className="font-serif text-3xl font-semibold text-foreground md:text-4xl">
                {product.name}
              </h1>
              <RatingStars rating={product.averageRating} count={product.reviewCount} />
              <p className="text-sm text-muted md:text-base">{product.description}</p>
            </div>
            <AddToCartSection
              productId={product.id}
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              stockStatus={product.stockStatus}
              shippingEstimateDays={product.shippingEstimateDays}
            />
            {product.specifications?.length ? (
              <section>
                <h2 className="text-lg font-semibold">Specifications</h2>
                <dl className="mt-3 divide-y divide-border text-sm">
                  {product.specifications.map((spec) => (
                    <div key={`${spec.group}-${spec.name}`} className="flex justify-between gap-6 py-2">
                      <dt className="text-muted">{spec.name}</dt>
                      <dd className="text-right font-medium">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        </div>
        {product.reviews.length ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Reviews</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {product.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </SiteShell>
  );
}
