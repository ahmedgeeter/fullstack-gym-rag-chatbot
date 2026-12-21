<img width="1901" height="871" alt="image" src="https://github.com/user-attachments/assets/4768e9a3-7da2-47f3-88a6-a5ed23238d35" />
<img width="1893" height="867" alt="Screenshot 2026-04-03 153753" src="https://github.com/user-attachments/assets/07d62cdf-7e76-47e2-9124-0b023f930010" />

# Coremont — Premium Fitness Storefront + RAG Assistant

A demo online store for gym equipment, with a RAG assistant that answers from the catalog and store policies. Coremont is a fictional brand.

## Highlights
- Product catalog with pricing, stock, and collections.
- RAG assistant: embeds the question with MiniLM, picks the 6 closest documents by cosine similarity, and sends them to the model with live catalog and shipping data.
- Falls back to keyword search when the index has no vectors or the embedding model cannot load.
- Local, curated product imagery mapped per SKU for a realistic storefront.
- Polished, premium UI (glass chat widget, smooth interactions, responsive layout).

## Problems Solved (Key Wins)
- **Image reliability**: swapped external placeholders for curated local assets with a Pexels-powered downloader.
- **Chat reliability**: added deterministic responses + safe fallbacks (no empty replies).
- **Data accuracy**: catalog snapshot injected for price/name questions.
- **Next.js 16 API fixes**: async params + error handling for collection routes.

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
- `PEXELS_API_KEY`

```bash
node scripts/download-product-images.mjs --force
npm run prisma:seed
npm run rag:index
npm run dev
```

## Scripts
- `npm run prisma:seed` — reset & seed catalog
- `npm run rag:index` — rebuild knowledge embeddings (deletes and recreates the `KnowledgeDocument` rows)
- `npm test` — retrieval tests
- `node scripts/download-product-images.mjs --force` — refresh local product imagery

## Demo Prompts
- “Say equipment names and prices.”
- “What’s your delivery time and return policy?”
- “I need a compact treadmill for home, what do you recommend?”

## Limitations
- The embedding model understands English only.
- Search compares the question with every document in memory. That is fine for a catalog this small; a larger one would need pgvector.

## Notes
- Large outputs (`.next`, `node_modules`, `.env`) are excluded via `.gitignore`.
- Product/collection images are optimized and under 1MB each.
