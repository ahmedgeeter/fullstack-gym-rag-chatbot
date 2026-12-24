import type { Metadata } from "next";
import { InfoPage } from "@/components/shared/InfoPage";

export const metadata: Metadata = { title: "Shipping & Returns | Coremont" };

export default function ShippingReturnsPage() {
  return (
    <InfoPage
      eyebrow="Support"
      title="Shipping & returns"
      description="Tracked delivery across Europe with clear timeframes."
      sections={[
        {
          title: "Delivery",
          points: [
            "Standard delivery: 5–7 working days",
            "Scheduled delivery: 4–6 working days",
            "White glove setup: 7–10 working days, including placement and assembly",
          ],
        },
        {
          title: "Returns",
          points: [
            "Unused equipment can be returned within 30 days",
            "Bundles must be returned as a complete set",
          ],
        },
      ]}
    />
  );
}
