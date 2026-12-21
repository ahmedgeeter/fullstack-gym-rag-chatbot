import assert from "node:assert/strict";
import { test } from "node:test";
import { cosineSimilarity, retrieve } from "../lib/rag/retrieval";

const doc = (id: string, content: string, embedding: number[]) => ({
  id,
  title: id,
  content,
  source: `faq:${id}`,
  embedding,
});

const docs = [
  doc("returns", "Returns are accepted within 30 days.", [1, 0]),
  doc("warranty", "Standard coverage lasts 24 months.", [0, 1]),
];

test("cosine similarity", () => {
  assert.equal(cosineSimilarity([1, 0], [2, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([0, 0], [1, 0]), 0);
});

test("ranks by vector, not by shared words", async () => {
  const result = await retrieve("returns", docs, async () => [0.1, 0.9], 1);
  assert.equal(result.method, "vector");
  assert.equal(result.documents[0].id, "warranty");
});

test("uses keywords while the index still holds zero vectors", async () => {
  const zeros = docs.map((d) => ({ ...d, embedding: [0, 0] }));
  const embed = async () => assert.fail("must not embed");
  const result = await retrieve("How long is warranty coverage?", zeros, embed, 1);
  assert.equal(result.method, "keyword");
  assert.equal(result.documents[0].id, "warranty");
});

test("uses keywords when the embedding model fails", async () => {
  const embed = async () => {
    throw new Error("offline");
  };
  const result = await retrieve("return policy", docs, embed, 1);
  assert.equal(result.method, "keyword");
  assert.equal(result.documents[0].id, "returns");
});

test("an empty index returns nothing", async () => {
  assert.deepEqual((await retrieve("hi", [], async () => [1])).documents, []);
});
