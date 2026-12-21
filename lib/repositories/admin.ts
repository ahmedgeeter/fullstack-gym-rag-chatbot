import { prisma } from "@/lib/db/prisma";
import type { OrderStatus, PaymentStatus, ReviewStatus, ShippingStatus } from "@prisma/client";
import { createOrder, type OrderDetails } from "@/lib/services/checkout";

export type AdminProductInput = {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  featured?: boolean;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  stockStatus?: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  originCountry: string;
  material: string;
  maxUserWeight?: number | null;
  assemblyRequired?: boolean;
  footprintTag: "COMPACT" | "MEDIUM" | "LARGE";
  usageType: "HOME" | "STUDIO" | "COMMERCIAL";
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  weightKg?: number | null;
  warrantyMonths: number;
  shippingEstimateDays: number;
  tags?: string[];
  categoryId: string;
  brandId: string;
  inventory?: {
    stock: number;
    reserved?: number;
    reorderLevel?: number;
    location?: string;
  };
  images?: Array<{ url: string; alt: string; sortOrder?: number }>;
  specifications?: Array<{
    group?: string;
    name: string;
    value: string;
    sortOrder?: number;
  }>;
};

const cleanUndefined = <T extends Record<string, unknown>>(input: T) =>
  Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)) as T;

const productInclude = {
  images: true,
  specifications: true,
  inventory: true,
  brand: true,
  category: true,
};

export const getAdminProducts = async (filters: {
  search?: string;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  categoryId?: string;
  brandId?: string;
}) => {
  const where: Record<string, unknown> = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.brandId) {
    where.brandId = filters.brandId;
  }

  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { sku: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  return prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: productInclude,
  });
};

export const getAdminProductById = async (id: string) => {
  return prisma.product.findUnique({ where: { id }, include: productInclude });
};

export const createAdminProduct = async (payload: AdminProductInput) => {
  const { images, specifications, inventory, tags, ...product } = payload;

  const created = await prisma.product.create({
    data: {
      ...product,
      currency: "EUR",
      tags: tags ?? [],
      featured: product.featured ?? false,
      status: product.status ?? "ACTIVE",
      stockStatus: product.stockStatus ?? "IN_STOCK",
      assemblyRequired: product.assemblyRequired ?? false,
      compareAtPrice: product.compareAtPrice ?? null,
      images: images?.length
        ? {
            create: images.map((image) => ({
              url: image.url,
              alt: image.alt,
              sortOrder: image.sortOrder ?? 0,
            })),
          }
        : undefined,
      specifications: specifications?.length
        ? {
            create: specifications.map((spec) => ({
              group: spec.group,
              name: spec.name,
              value: spec.value,
              sortOrder: spec.sortOrder ?? 0,
            })),
          }
        : undefined,
      inventory: inventory
        ? {
            create: {
              stock: inventory.stock,
              reserved: inventory.reserved ?? 0,
              reorderLevel: inventory.reorderLevel,
              location: inventory.location,
            },
          }
        : undefined,
    },
  });

  return prisma.product.findUnique({ where: { id: created.id }, include: productInclude });
};

export const updateAdminProduct = async (id: string, payload: Partial<AdminProductInput>) => {
  const { images, specifications, inventory, tags, ...rest } = payload;
  const data = cleanUndefined({ ...rest, tags, compareAtPrice: rest.compareAtPrice });

  return prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: {
        ...data,
        tags: tags === undefined ? undefined : tags,
      },
    });

    if (images !== undefined) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (images.length) {
        await tx.productImage.createMany({
          data: images.map((image) => ({
            productId: id,
            url: image.url,
            alt: image.alt,
            sortOrder: image.sortOrder ?? 0,
          })),
        });
      }
    }

    if (specifications !== undefined) {
      await tx.productSpecification.deleteMany({ where: { productId: id } });
      if (specifications.length) {
        await tx.productSpecification.createMany({
          data: specifications.map((spec) => ({
            productId: id,
            group: spec.group,
            name: spec.name,
            value: spec.value,
            sortOrder: spec.sortOrder ?? 0,
          })),
        });
      }
    }

    if (inventory !== undefined) {
      await tx.inventory.upsert({
        where: { productId: id },
        update: {
          stock: inventory.stock,
          reserved: inventory.reserved ?? 0,
          reorderLevel: inventory.reorderLevel,
          location: inventory.location,
        },
        create: {
          productId: id,
          stock: inventory.stock,
          reserved: inventory.reserved ?? 0,
          reorderLevel: inventory.reorderLevel,
          location: inventory.location,
        },
      });
    }

    return tx.product.findUnique({ where: { id }, include: productInclude });
  });
};

export const archiveAdminProduct = async (id: string) => {
  return prisma.product.update({
    where: { id },
    data: { status: "ARCHIVED" },
    include: productInclude,
  });
};

export const getAdminOrders = async (filters: {
  status?: string;
  paymentStatus?: string;
  shippingStatus?: string;
}) => {
  const where: Record<string, unknown> = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.paymentStatus) {
    where.paymentStatus = filters.paymentStatus;
  }

  if (filters.shippingStatus) {
    where.shippingStatus = filters.shippingStatus;
  }

  return prisma.order.findMany({
    where,
    orderBy: { placedAt: "desc" },
    include: {
      items: true,
      shippingMethod: true,
      paymentMethod: true,
    },
  });
};

export const getAdminOrderById = async (id: string) => {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      shippingMethod: true,
      paymentMethod: true,
    },
  });
};

export const updateAdminOrder = async (
  id: string,
  payload: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    shippingStatus?: ShippingStatus;
  }
) => {
  const data = cleanUndefined(payload);
  return prisma.order.update({ where: { id }, data, include: { items: true } });
};

export const cancelAdminOrder = async (id: string) => {
  return prisma.order.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: { items: true },
  });
};

export const createAdminOrder = async (
  payload: OrderDetails & { items: Array<{ productId: string; quantity: number }> }
) => prisma.$transaction((tx) => createOrder(tx, payload.items, payload));

export const getAdminFaqs = async () => {
  return prisma.fAQ.findMany({ orderBy: { sortOrder: "asc" } });
};

export const createAdminFaq = async (payload: {
  question: string;
  answer: string;
  category?: string;
  sortOrder?: number;
}) => {
  return prisma.fAQ.create({
    data: {
      question: payload.question,
      answer: payload.answer,
      category: payload.category,
      sortOrder: payload.sortOrder ?? 0,
    },
  });
};

export const updateAdminFaq = async (
  id: string,
  payload: { question?: string; answer?: string; category?: string; sortOrder?: number }
) => {
  const data = cleanUndefined(payload);
  return prisma.fAQ.update({ where: { id }, data });
};

export const deleteAdminFaq = async (id: string) => {
  return prisma.fAQ.delete({ where: { id } });
};

export const getAdminReviews = async (filters: { status?: string; productSlug?: string }) => {
  const where: Record<string, unknown> = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.productSlug) {
    where.product = { slug: filters.productSlug };
  }

  return prisma.review.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { product: true, customer: true },
  });
};

export const updateAdminReviewStatus = async (id: string, status: ReviewStatus) => {
  return prisma.review.update({
    where: { id },
    data: { status },
    include: { product: true, customer: true },
  });
};
