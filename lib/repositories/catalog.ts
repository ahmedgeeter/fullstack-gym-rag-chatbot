import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

const images = { orderBy: { sortOrder: "asc" as const } };
const activeCount = { select: { products: { where: { status: "ACTIVE" as const } } } };

// Reviews are public, so only the reviewer's name leaves the database.
const publicReview = {
  where: { status: "APPROVED" as const },
  orderBy: { createdAt: "desc" as const },
  include: { customer: { select: { firstName: true, lastName: true } } },
};

const withRating = <T extends { reviews: Array<{ rating: number }> }>(product: T) => ({
  ...product,
  averageRating: product.reviews.length
    ? product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.reviews.length
    : 0,
  reviewCount: product.reviews.length,
});

export type ProductQuery = {
  page: number;
  pageSize: number;
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  usageType?: "HOME" | "STUDIO" | "COMMERCIAL";
  footprintTag?: "COMPACT" | "MEDIUM" | "LARGE";
  stockStatus?: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  featured?: boolean;
  sort?: "featured" | "price-asc" | "price-desc" | "newest";
};

export const getCategories = async () => {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: activeCount },
  });
  return categories.map(({ _count, ...category }) => ({ ...category, productCount: _count.products }));
};

export const getBrands = async () => {
  const brands = await prisma.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: activeCount },
  });
  return brands.map(({ _count, ...brand }) => ({ ...brand, productCount: _count.products }));
};

export const getCollections = async () => {
  return prisma.collection.findMany({
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }],
  });
};

export const getCollectionBySlug = async (slug: string) => {
  const collection = await prisma.collection.findUnique({
    where: { slug },
    include: {
      products: {
        where: { product: { status: "ACTIVE" } },
        orderBy: { sortOrder: "asc" },
        include: {
          product: {
            include: {
              images,
              category: true,
              brand: true,
              reviews: { where: { status: "APPROVED" }, select: { rating: true } },
            },
          },
        },
      },
    },
  });
  if (!collection) return null;

  const { products, ...rest } = collection;
  return { ...rest, items: products.map((entry) => withRating(entry.product)) };
};

export const getProducts = async (query: ProductQuery) => {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 12;
  const skip = (page - 1) * pageSize;

  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };

  if (query.category) {
    where.category = { slug: query.category };
  }

  if (query.brand) {
    where.brand = { slug: query.brand };
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { shortDescription: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = { gte: query.minPrice, lte: query.maxPrice };
  }

  if (query.usageType) {
    where.usageType = query.usageType;
  }

  if (query.footprintTag) {
    where.footprintTag = query.footprintTag;
  }

  if (query.stockStatus) {
    where.stockStatus = query.stockStatus;
  }

  if (typeof query.featured === "boolean") {
    where.featured = query.featured;
  }

  const orderBy = ((): Prisma.ProductOrderByWithRelationInput[] => {
    switch (query.sort) {
      case "price-asc":
        return [{ price: "asc" }];
      case "price-desc":
        return [{ price: "desc" }];
      case "newest":
        return [{ createdAt: "desc" }];
      default:
        return [{ featured: "desc" }, { createdAt: "desc" }];
    }
  })();

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      include: {
        images,
        brand: true,
        category: true,
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    }),
  ]);

  const items = products.map(withRating);

  const totalPages = Math.ceil(total / pageSize);

  return { items, total, totalPages, page, pageSize };
};

export const getProductBySlug = async (slug: string) => {
  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      images,
      specifications: { orderBy: { sortOrder: "asc" } },
      brand: true,
      category: true,
      reviews: publicReview,
    },
  });
  return product && withRating(product);
};

export const getProductReviews = async (slug: string) => {
  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: { reviews: publicReview },
  });
  return product?.reviews ?? null;
};

export const getReviews = async (productSlug?: string) =>
  prisma.review.findMany({
    ...publicReview,
    where: { ...publicReview.where, ...(productSlug ? { product: { slug: productSlug } } : {}) },
  });

export const getFaqs = async () => {
  return prisma.fAQ.findMany({ orderBy: { sortOrder: "asc" } });
};
