/**
 * 책 자료 찾기 — Pinecone 키가 있으면 Pinecone, 없으면 data/cbt_knowledge.json에서 직접 찾는다
 *
 * 팀원이 Pinecone 키 없이도 다시 보기(Reframe)의 책 근거 카드를 볼 수 있게 하려는 것이다.
 * 자료 30개가 Pinecone에 올린 것과 같고(scripts/seed-pinecone.ts), 임베딩 모델과 차원도 같다.
 */

import cbtData from "@/data/cbt_knowledge.json";
import { embedText, embedTexts } from "@/lib/embedding";
import { queryCBTChunks } from "@/lib/pinecone";
import type { BookChunk } from "@/types";

type Chunk = (typeof cbtData.chunks)[number];

// scripts/seed-pinecone.ts 의 buildChunkText와 같아야 한다
const chunkText = (c: Chunk) =>
  [
    `Cognitive distortion: ${c.distortionType}`,
    `Tags: ${c.tags.join(", ")}`,
    c.text,
    `Socratic questions: ${c.socraticQuestions.join(" | ")}`,
  ].join("\n");

function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; }
  return dot / (Math.sqrt(na * nb) || 1);
}

// 서버가 켜져 있는 동안 한 번만 만든다. 실패하면 다음 요청에서 다시 시도한다.
const store = globalThis as unknown as { bookVectors?: Promise<number[][]> };
function bookVectors(): Promise<number[][]> {
  store.bookVectors ??= embedTexts(cbtData.chunks.map(chunkText), "RETRIEVAL_DOCUMENT").catch((err) => {
    store.bookVectors = undefined;
    throw err;
  });
  return store.bookVectors;
}

async function searchLocal(query: string, topK: number, minScore: number): Promise<BookChunk[]> {
  const [vectors, q] = await Promise.all([bookVectors(), embedText(query, "RETRIEVAL_QUERY")]);
  return cbtData.chunks
    .map((c, i) => ({ c, score: cosine(vectors[i], q) }))
    .filter(({ score }) => score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(({ c, score }): BookChunk => ({
      id: c.id,
      quote: c.text,
      source: c.source,
      score,
      socraticQuestions: c.socraticQuestions,
      distortionType: c.distortionType,
      relatedMoods: c.relatedMoods,
      tags: c.tags,
    }));
}

/** query는 개인정보를 가린 글이어야 한다 */
export function searchBooks(query: string, topK = 3, minScore = 0.5): Promise<BookChunk[]> {
  return process.env.PINECONE_API_KEY
    ? queryCBTChunks(query, topK, minScore)
    : searchLocal(query, topK, minScore);
}
