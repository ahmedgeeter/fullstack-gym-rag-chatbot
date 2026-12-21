type Vector = number[];

export type DocumentVector = {
  id: string;
  title: string;
  content: string;
  source: string;
  embedding: Vector;
};

export const cosineSimilarity = (a: Vector, b: Vector) => {
  let dot = 0;
  let aNorm = 0;
  let bNorm = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    aNorm += a[i] * a[i];
    bNorm += b[i] * b[i];
  }

  if (!aNorm || !bNorm) return 0;
  return dot / (Math.sqrt(aNorm) * Math.sqrt(bNorm));
};

const words = (text: string) =>
  new Set((text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).map((w) => w.replace(/s$/, "")));

/** Share of the question's words that appear in the document. */
export const keywordOverlap = (query: string, doc: { title: string; content: string }) => {
  const queryWords = words(query);
  if (!queryWords.size) return 0;
  const docWords = words(`${doc.title} ${doc.content}`);
  return [...queryWords].filter((word) => docWords.has(word)).length / queryWords.size;
};

/**
 * Return the documents closest to the question. Falls back to shared words when
 * the index holds no real vectors yet or the embedding model cannot be loaded.
 */
export const retrieve = async <T extends DocumentVector>(
  query: string,
  documents: T[],
  embed: (text: string) => Promise<Vector>,
  limit = 6
): Promise<{ method: "vector" | "keyword"; documents: T[] }> => {
  const top = (score: (doc: T) => number) =>
    documents
      .map((doc) => ({ doc, score: score(doc) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ doc }) => doc);

  if (documents.length && documents.every((doc) => doc.embedding.some((value) => value !== 0))) {
    try {
      const vector = await embed(query);
      return { method: "vector", documents: top((doc) => cosineSimilarity(vector, doc.embedding)) };
    } catch (error) {
      console.error("Embedding failed, using keyword search.", error);
    }
  }
  return { method: "keyword", documents: top((doc) => keywordOverlap(query, doc)) };
};
