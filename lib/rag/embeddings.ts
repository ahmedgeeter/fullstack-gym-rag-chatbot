import path from "node:path";
import os from "node:os";
import type { FeatureExtractionPipeline } from "@xenova/transformers";

const MODEL = "Xenova/all-MiniLM-L6-v2";

let extractor: Promise<FeatureExtractionPipeline> | undefined;

const loadExtractor = async () => {
  const { env, pipeline } = await import("@xenova/transformers");
  // The default cache is inside node_modules, which is read-only on Vercel.
  env.cacheDir = path.join(os.tmpdir(), "transformers-cache");
  return pipeline("feature-extraction", MODEL);
};

/** Embed English text as a unit vector of 384 numbers. */
export const embedText = async (text: string): Promise<number[]> => {
  extractor ??= loadExtractor().catch((error) => {
    extractor = undefined; // let the next request try again
    throw error;
  });
  const output = await (await extractor)(text, { pooling: "mean", normalize: true });
  return Array.from(output.data as Float32Array);
};
