import { prisma } from "../lib/db/prisma";
import { embedText } from "../lib/rag/embeddings";
import { loadKnowledge } from "../lib/rag/knowledge";

const chunkText = (text: string, chunkSize = 1200, overlap = 200) => {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= chunkSize) return [trimmed];

  const chunks: string[] = [];
  let start = 0;

  while (start < trimmed.length) {
    const end = Math.min(trimmed.length, start + chunkSize);
    chunks.push(trimmed.slice(start, end));
    if (end === trimmed.length) break;
    const nextStart = Math.max(end - overlap, 0);
    if (nextStart <= start) break;
    start = nextStart;
  }

  return chunks;
};

const indexKnowledge = async () => {
  const inputs = await loadKnowledge();
  await prisma.knowledgeDocument.deleteMany();

  for (const entry of inputs) {
    const chunks = chunkText(entry.content);

    for (const chunk of chunks) {
      // The title often holds the words people ask with, so it is embedded too.
      const embedding = await embedText(`${entry.title}\n${chunk}`);
      await prisma.knowledgeDocument.create({
        data: {
          source: entry.source,
          title: entry.title,
          content: chunk,
          embedding,
        },
      });
    }
  }
};

indexKnowledge()
  .then(() => {
    console.log("Coremont knowledge indexed.");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
