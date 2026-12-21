import type { Metadata } from "next";
import { EmptyState } from "@/components/shared/EmptyState";
import { FAQAccordion } from "@/components/shared/FAQAccordion";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SiteShell } from "@/components/site/SiteShell";
import { fetchStorefront } from "@/lib/utils/storefront";
import type { FAQ } from "@/types/catalog";

export const metadata: Metadata = { title: "FAQ | Coremont" };

export default async function FaqPage() {
  const { data } = await fetchStorefront<FAQ[]>("/api/faqs");

  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl space-y-8 px-6 py-10">
        <SectionHeading eyebrow="Support" title="Frequently asked questions" />
        {data?.length ? (
          <FAQAccordion items={data} />
        ) : (
          <EmptyState title="Questions are not available right now" />
        )}
      </div>
    </SiteShell>
  );
}
