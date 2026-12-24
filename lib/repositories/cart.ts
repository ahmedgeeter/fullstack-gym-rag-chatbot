import { ApiException } from "@/lib/api/errors";
import { prisma } from "@/lib/db/prisma";

const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      product: {
        include: { images: { orderBy: { sortOrder: "asc" as const } }, brand: true, category: true },
      },
    },
  },
};

/** The open cart of this visitor; the token comes from an httpOnly cookie. */
export const ensureCart = async (guestToken: string) => {
  const cart = await prisma.cart.upsert({
    where: { guestToken },
    update: {},
    create: { guestToken },
    include: cartInclude,
  });

  return {
    id: cart.id,
    status: cart.status,
    currency: cart.currency,
    items: cart.items,
    subtotal: cart.items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0),
    itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
  };
};

export const setCartItem = async (guestToken: string, productId: string, quantity: number) => {
  const cart = await ensureCart(guestToken);
  const product = await prisma.product.findFirst({ where: { id: productId, status: "ACTIVE" } });

  if (!product) {
    throw new ApiException("Product not found.", "NOT_FOUND", 404);
  }
  if (product.stockStatus === "OUT_OF_STOCK") {
    throw new ApiException("This product is out of stock.", "OUT_OF_STOCK", 409);
  }

  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    update: { quantity, unitPrice: product.price },
    create: { cartId: cart.id, productId, quantity, unitPrice: product.price },
  });

  return ensureCart(guestToken);
};

export const removeCartItem = async (guestToken: string, itemId: string) => {
  await prisma.cartItem.deleteMany({ where: { id: itemId, cart: { guestToken } } });
  return ensureCart(guestToken);
};
