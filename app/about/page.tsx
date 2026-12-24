import type { Metadata } from "next";
import { InfoPage } from "@/components/shared/InfoPage";

export const metadata: Metadata = { title: "About | Coremont" };

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About"
      title="A demo store for an AI shopping assistant"
      description="Coremont is a fictional brand. The products, reviews and policies are sample data, and orders are never charged or shipped."
      sections={[
        {
          title: "What to try",
          points: [
            "Open the chat in the corner and ask for a compact treadmill, prices, or the returns policy",
            "The assistant finds the closest documents by meaning, then answers from them and the live catalog",
            "Filter the shop, open a product and place a demo order",
          ],
        },
        {
          title: "Materials & care",
          points: [
            "Wipe surfaces with a soft, damp cloth and avoid abrasive cleaners on finished steel",
            "Store adjustable parts in their base trays and use mats under heavy equipment",
            "Standard warranty is 24 months, and up to 60 months for frames and drive systems",
          ],
        },
      ]}
    />
  );
}
