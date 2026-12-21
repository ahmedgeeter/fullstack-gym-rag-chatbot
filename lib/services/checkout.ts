import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { ApiException } from "@/lib/api/errors";
import { prisma } from "@/lib/db/prisma";

export type OrderDetails = {
  email: string;
  phone?: string;
  shippingAddress: Record<string, unknown>;
  billingAddress?: Record<string, unknown>;
  shippingMethodId?: string;
  paymentMethodId?: string;
};

type OrderLine = { productId: string; quantity: number };

/** The chosen active method, or the first active one when none was chosen. */
const pickMethod = (id?: string) => ({
  where: { active: true, ...(id ? { id } : {}) },
  orderBy: { sortOrder: "asc" as const },
});

/** Create an order at current catalog prices. */
export const createOrder = async (
  tx: Prisma.TransactionClient,
  lines: OrderLine[],
  details: OrderDetails
) => {
  const products = await tx.product.findMany({
    where: { id: { in: lines.map((line) => line.productId) }, status: "ACTIVE" },
  });
  const byId = new Map(products.map((product) => [product.id, product]));

  const items = lines.map(({ productId, quantity }) => {
    const product = byId.get(productId);
    if (!product || product.stockStatus === "OUT_OF_STOCK") {
      throw new ApiException(
        product ? `${product.name} is out of stock.` : "A product is no longer available.",
        "PRODUCT_UNAVAILABLE",
        409
      );
    }
    return {
      productId,
      productName: product.name,
      sku: product.sku,
      unitPrice: product.price,
      quantity,
      lineTotal: product.price.mul(quantity),
      productSnapshot: JSON.parse(JSON.stringify(product)) as Prisma.InputJsonValue,
    };
  });

  const [shippingMethod, paymentMethod] = await Promise.all([
    tx.shippingMethod.findFirst(pickMethod(details.shippingMethodId)),
    tx.paymentMethod.findFirst(pickMethod(details.paymentMethodId)),
  ]);
  if (!shippingMethod || !paymentMethod) {
    throw new ApiException("Choose a valid shipping and payment method.", "METHOD_UNAVAILABLE", 422);
  }

  const subtotal = items.reduce((sum, item) => sum.add(item.lineTotal), new Prisma.Decimal(0));

  return tx.order.create({
    data: {
      orderNumber: `CM-${randomBytes(5).toString("hex").toUpperCase()}`,
      guestEmail: details.email,
      subtotal,
      shippingTotal: shippingMethod.price,
      taxTotal: 0, // Catalog prices include VAT.
      discountTotal: 0,
      total: subtotal.add(shippingMethod.price),
      currency: "EUR",
      shippingMethodId: shippingMethod.id,
      paymentMethodId: paymentMethod.id,
      shippingAddressSnapshot: { ...details.shippingAddress, phone: details.phone } as Prisma.InputJsonValue,
      billingAddressSnapshot: details.billingAddress as Prisma.InputJsonValue | undefined,
      items: { create: items },
    },
    include: { items: true, shippingMethod: true, paymentMethod: true },
  });
};

export const createOrderFromCart = async (guestToken: string, details: OrderDetails) =>
  prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({ where: { guestToken }, include: { items: true } });
    if (!cart?.items.length) return null;

    // Only one request can close the cart, so a double click makes one order.
    const closed = await tx.cart.updateMany({
      where: { id: cart.id, status: "ACTIVE" },
      data: { status: "ORDERED" },
    });
    if (!closed.count) return null;

    return createOrder(tx, cart.items, details);
  });
