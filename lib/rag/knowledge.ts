import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";

export type KnowledgeInput = {
  source: string;
  title: string;
  content: string;
};

const loadMarkdownKnowledge = async () => {
  const directory = path.join(process.cwd(), "content", "knowledge");
  const entries = await fs.readdir(directory);

  const docs: KnowledgeInput[] = [];
  for (const file of entries) {
    if (!file.endsWith(".md")) continue;
    const raw = await fs.readFile(path.join(directory, file), "utf-8");
    const [firstLine, ...rest] = raw.split("\n");
    const title = firstLine.replace(/^#\s*/, "").trim() || file.replace(/\.md$/, "");
    docs.push({ source: `markdown:${file}`, title, content: rest.join("\n").trim() });
  }

  return docs;
};

const loadDatabaseKnowledge = async () => {
  const [products, categories, collections, faqs, shipping, payment] = await Promise.all([
    prisma.product.findMany({ where: { status: "ACTIVE" }, include: { brand: true, category: true } }),
    prisma.category.findMany(),
    prisma.collection.findMany(),
    prisma.fAQ.findMany(),
    prisma.shippingMethod.findMany(),
    prisma.paymentMethod.findMany(),
  ]);

  const docs: KnowledgeInput[] = [];

  products.forEach((product: (typeof products)[number]) => {
    const lines = [
      `Product: ${product.name}`,
      product.shortDescription ?? "",
      product.description ?? "",
      `Price: €${product.price}`,
      `Category: ${product.category?.name ?? ""}`,
      `Brand: ${product.brand?.name ?? ""}`,
      `Usage: ${product.usageType ?? ""}`,
      `Footprint: ${product.footprintTag ?? ""}`,
      `Stock: ${product.stockStatus}`,
      `Warranty: ${product.warrantyMonths ? `${product.warrantyMonths} months` : ""}`,
      `Shipping estimate: ${product.shippingEstimateDays ?? ""} days`,
    ].filter(Boolean);

    docs.push({
      source: `product:${product.slug}`,
      title: product.name,
      content: lines.join("\n"),
    });
  });

  categories.forEach((category: (typeof categories)[number]) => {
    docs.push({
      source: `category:${category.slug}`,
      title: `Category: ${category.name}`,
      content: category.description ?? category.name,
    });
  });

  collections.forEach((collection: (typeof collections)[number]) => {
    docs.push({
      source: `collection:${collection.slug}`,
      title: `Collection: ${collection.name}`,
      content: collection.description ?? collection.name,
    });
  });

  faqs.forEach((faq: (typeof faqs)[number]) => {
    docs.push({
      source: `faq:${faq.id}`,
      title: faq.question,
      content: faq.answer,
    });
  });

  shipping.forEach((method: (typeof shipping)[number]) => {
    docs.push({
      source: `shipping:${method.name}`,
      title: `Shipping: ${method.name}`,
      content: `Price: €${method.price}. ETA: ${method.etaDays} days.`,
    });
  });

  payment.forEach((method: (typeof payment)[number]) => {
    docs.push({
      source: `payment:${method.name}`,
      title: `Payment: ${method.name}`,
      content: `Type: ${method.type}. Provider: ${method.provider ?? ""}`,
    });
  });

  return docs;
};

/** Everything the assistant may answer from: the policy pages and the public catalog. */
export const loadKnowledge = async () =>
  (await Promise.all([loadMarkdownKnowledge(), loadDatabaseKnowledge()])).flat();
