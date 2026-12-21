import { prisma } from "@/lib/db/prisma";

/** Orders hold addresses, so the caller must know both the number and the email. */
export const findOrder = async (orderNumber: string, email: string) => {
  const sameEmail = { equals: email, mode: "insensitive" as const };
  return prisma.order.findFirst({
    where: {
      orderNumber,
      OR: [{ guestEmail: sameEmail }, { customer: { email: sameEmail } }],
    },
    include: { items: true, shippingMethod: true, paymentMethod: true },
  });
};
