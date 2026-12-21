import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SiteShell } from "@/components/site/SiteShell";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = { title: "Cart | Coremont" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const active = { where: { active: true }, orderBy: { sortOrder: "asc" as const } };
  const [shipping, payment] = await Promise.all([
    prisma.shippingMethod.findMany(active),
    prisma.paymentMethod.findMany(active),
  ]);

  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-6xl space-y-8 px-6 py-10">
        <SectionHeading eyebrow="Cart" title="Your order" />
        <CartView
          shippingMethods={shipping.map(({ id, name, price, etaDays }) => ({
            id,
            name,
            price: Number(price),
            etaDays,
          }))}
          paymentMethods={payment.map(({ id, name }) => ({ id, name }))}
        />
      </div>
    </SiteShell>
  );
}
