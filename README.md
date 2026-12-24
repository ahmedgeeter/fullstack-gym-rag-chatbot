# Coremont: demo gym store with a RAG assistant

A demo online store for gym equipment, with a RAG assistant that answers from the catalog and store policies. Coremont is a fictional brand.

[![Live demo](https://img.shields.io/badge/Live_demo-00C853)](https://fullstack-gym-rag-chatbot.vercel.app/)
[![CI](https://github.com/ahmedgeeter/fullstack-gym-rag-chatbot/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmedgeeter/fullstack-gym-rag-chatbot/actions/workflows/ci.yml)

![Storefront home page](https://github.com/user-attachments/assets/4768e9a3-7da2-47f3-88a6-a5ed23238d35)
![The chat assistant answering a question](https://github.com/user-attachments/assets/07d62cdf-7e76-47e2-9124-0b023f930010)

## What it does
- Shop with filters, collections, product pages, a cart and a demo checkout. Nothing is charged or shipped.
- RAG assistant: embeds the question with MiniLM, picks the 6 closest documents by cosine similarity, and sends them to the model with live prices and delivery options.
- Answers in English or Arabic.
- Falls back to keyword search when the index is empty or the embedding model cannot load, and shows the closest document when the language model is down.
- Admin API for products, orders, reviews and FAQs, closed unless the request carries `ADMIN_API_TOKEN`.

## Tech Stack
Next.js 16 (App Router), TypeScript, Tailwind CSS, Prisma, PostgreSQL, local embeddings (Xenova), Groq for generation.

## Quick Start
```bash
npm install
npm run prisma:generate
```

Create `.env` (not committed):
- `DATABASE_URL`
- `GROQ_API_KEY`
- `ADMIN_API_TOKEN`: optional; the admin API stays closed without it
- `PEXELS_API_KEY`: only for downloading product images again

```bash
npx prisma migrate deploy
npm run prisma:seed
npm run rag:index
npm run dev
```

## Scripts
- `npm run prisma:seed` — reset & seed catalog
- `npm run rag:index` — rebuild knowledge embeddings (deletes and recreates the `KnowledgeDocument` rows)
- `npm test` — retrieval, validation and admin access tests
- `node scripts/download-product-images.mjs --force` — refresh local product imagery

## Demo Prompts
- “Say equipment names and prices.”
- “What’s your delivery time and return policy?”
- “I need a compact treadmill for home, what do you recommend?”

## Limitations
- Checkout is a demo: no payment, no emails, and stock levels do not change.
- Products, reviews and customers are sample data.
- The embedding model understands English only, so Arabic questions are first translated by the language model. That adds one model call.
- Search compares the question with every document in memory. That is fine for a catalog this small; a larger one would need pgvector.

## Next
1. Replace the English embedding model with a multilingual one and remove the translation step.
2. Write a set of questions with known answers and measure how often the right document is found.
