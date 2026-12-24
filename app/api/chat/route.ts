import { respondSuccess } from "@/lib/api/response";
import { handleApiError } from "@/lib/api/errors";
import { prisma } from "@/lib/db/prisma";
import { embedText } from "@/lib/rag/embeddings";
import { loadKnowledge } from "@/lib/rag/knowledge";
import { buildSystemPrompt } from "@/lib/rag/prompt";
import { retrieve, type DocumentVector } from "@/lib/rag/retrieval";
import { chatSchema } from "@/lib/validators/chat";

export const runtime = "nodejs";

const CACHE_TTL_MS = 1000 * 60 * 10;
const MAX_CONTEXT_CHARS = 8000;

let cachedDocs: DocumentVector[] | null = null;
let cachedAt = 0;

const loadDocuments = async () => {
  if (!cachedDocs || Date.now() - cachedAt >= CACHE_TTL_MS) {
    const documents = await prisma.knowledgeDocument.findMany();
    // Before the first `npm run rag:index`, search the same texts by keywords.
    cachedDocs = documents.length
      ? documents.map((doc) => ({ ...doc, embedding: doc.embedding as number[] }))
      : (await loadKnowledge()).map((doc) => ({ ...doc, id: doc.source, embedding: [] }));
    cachedAt = Date.now();
  }
  return cachedDocs;
};

const categoryPatterns: Array<[RegExp, string]> = [
  [/\b(treadmills?|run(ning)?)\b/i, "treadmills"],
  [/\b(bikes?|cycl(e|ing)|spin(ning)?)\b/i, "exercise-bikes"],
  [/\b(rowers?|rowing)\b/i, "rowing-machines"],
  [/\bbench(es)?\b/i, "benches"],
  [/\bdumbbells?\b/i, "adjustable-dumbbells"],
  [/\b(racks?|rigs?|squats?)\b/i, "racks-rigs"],
  [/\b(cables?|pulleys?)\b/i, "cable-systems"],
  [/\b(mats?|bands?|accessor(y|ies))\b/i, "mats-accessories"],
  [/\b(bundles?|studio setup|home gym)\b/i, "bundles"],
];

/** Current prices and delivery options, which the index may hold in an older version. */
const loadLiveData = async (question: string) => {
  const category = categoryPatterns.find(([pattern]) => pattern.test(question))?.[1];
  const wantsCatalog =
    category || /name|price|cost|list|catalog|recommend|suggest|looking for|need|best|compact/i.test(question);
  const wantsShipping = /ship|deliver|return|refund|warranty|guarantee/i.test(question);

  const [products, methods] = await Promise.all([
    wantsCatalog
      ? prisma.product.findMany({
          where: { status: "ACTIVE", ...(category ? { category: { slug: category } } : {}) },
          include: { category: true },
          orderBy: { createdAt: "desc" },
          take: 20,
        })
      : [],
    wantsShipping
      ? prisma.shippingMethod.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } })
      : [],
  ]);

  return [
    ...products.map(
      (p) =>
        `- ${p.name} [${p.category.name}]: €${p.price}. ${p.shortDescription} Warranty: ${p.warrantyMonths} months. Stock: ${p.stockStatus}.`
    ),
    ...methods.map((m) => `- ${m.name}: €${m.price} (${m.etaDays} days)`),
  ].join("\n");
};

const askModel = async (system: string, messages: Array<{ role: string; content: string }>) => {
  if (!process.env.GROQ_API_KEY) return "";

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_CHAT_MODEL ?? "openai/gpt-oss-20b",
        temperature: 0.2,
        messages: [{ role: "system", content: system }, ...messages],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) {
      console.error("Groq answered", response.status, await response.text());
      return "";
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() ?? "";
  } catch (error) {
    console.error("Groq request failed", error);
    return "";
  }
};

/** The catalog, the keyword patterns and the embedding model are English, so search in English. */
const toSearchQuery = async (question: string) => {
  if (!/\p{Script=Arabic}/u.test(question)) return question;
  const translated = await askModel(
    "Translate the customer's message to English for a fitness equipment store search. Return only the translation.",
    [{ role: "user", content: question }]
  );
  return translated || question;
};

export async function POST(request: Request) {
  try {
    const { messages } = chatSchema.parse(await request.json());
    const question = messages[messages.length - 1].content;

    const query = await toSearchQuery(question);

    const [liveData, { documents }] = await Promise.all([
      loadLiveData(query),
      loadDocuments().then((docs) => retrieve(query, docs, embedText)),
    ]);
    const knowledge = documents.map((doc) => `${doc.title}\n${doc.content}`).join("\n---\n");
    const context = `${liveData}\n\n${knowledge}`.slice(0, MAX_CONTEXT_CHARS);

    const reply =
      (await askModel(buildSystemPrompt(context), messages)) ||
      (documents.length
        ? `The assistant cannot write an answer right now. This is the closest information in the store:\n\n${documents[0].title}\n${documents[0].content}`
        : "The assistant is not available right now. Please try again later.");

    return respondSuccess({ reply });
  } catch (error) {
    return handleApiError(error);
  }
}
