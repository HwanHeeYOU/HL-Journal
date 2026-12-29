/**
 * 일기 하나 → 답변 하나 (서버 전용)
 *
 * 위기 확인 → 개인정보 가리기 → 구절 읽기 → 방향 정하기(lib/direction.ts) → 답변 만들기 → 저장
 */

import type { Prisma, ReflectDirection } from "@prisma/client";
import { prisma } from "@/lib/db";
import { looksLikeCrisis } from "@/lib/crisis";
import { maskPII } from "@/lib/utils";
import { generateJSON } from "@/lib/gemini";
import { displayLabel } from "@/lib/knowledge";
import { searchBooks } from "@/lib/book-search";
import { customEmotions, moodValue, selectedEmotions, type Moods } from "@/lib/emotions";
import {
  READING_INSTRUCTION, READING_SCHEMA, buildReadingPrompt, decideDirection,
  type Reading, type Routing,
} from "@/lib/direction";
import {
  SAVOR_SCHEMA, SAVOR_SYSTEM_INSTRUCTION, buildSavorPrompt, resolveSavorReflection,
  type SavorLLMOutput,
} from "@/lib/savor-prompt";
import {
  REFRAME_SCHEMA, buildReframePrompt, reframeInstruction,
  type FeedbackTone, type ReframeLLMOutput,
} from "@/lib/reframe-prompt";
import {
  ENTRY_INCLUDE, REFRAME_VERSION, reflectionOf,
  type FullEntry, type ReframeLog, type SavorLog,
} from "@/lib/entries";
import type { BookChunk } from "@/types";
import type { Reflection } from "@/types/journal";

export class CrisisError extends Error {}

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;
const clean = (s: unknown, max: number) =>
  String(s ?? "").replace(EMOJI, "").replace(/\s+/g, " ").trim().slice(0, max);

/** 질문 모양이 아니면 보여 주지 않는다 */
function cleanQuestion(s: unknown): string {
  const q = clean(s, 240).replace(/？$/u, "?");
  return q.endsWith("?") ? q : "";
}

/** "기쁨 60, 긴장 40, 후련함" */
export function describeMoods(moods: Moods | null): string {
  return [
    ...selectedEmotions(moods).map((e) => `${e.label} ${moodValue(moods, e.key)}`),
    ...customEmotions(moods),
  ].join(", ");
}

/** 방향을 정한다. 평가 스크립트도 이 함수를 그대로 쓴다 */
export async function routeDiary(text: string, moods: Moods | null): Promise<Routing> {
  if (looksLikeCrisis(text)) throw new CrisisError();
  const reading = await generateJSON<Reading>(buildReadingPrompt(text, maskPII(describeMoods(moods))), {
    systemInstruction: READING_INSTRUCTION,
    schema: READING_SCHEMA,
    temperature: 0,
    maxOutputTokens: 1024,
    timeoutMs: 15_000,
  });
  if (reading.safety === "crisis") throw new CrisisError();
  return decideDirection(reading, text, moods);
}

async function recentSavor(userId: string, entryId: string) {
  const rows = await prisma.savorResult.findMany({
    where: { entry: { userId }, NOT: { entryId } },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: { lensId: true, angle: true, reflectionLog: true },
  });
  return {
    recentLensIds: rows.map((r) => r.lensId),
    recentAngles: rows.slice(0, 3).map((r) => r.angle),
    recentVariantIds: rows.map((r) => (r.reflectionLog as unknown as SavorLog)?.variantId).filter(Boolean),
  };
}

async function makeSavor(entry: FullEntry, text: string, moods: Moods | null, evidence: string[], switched: boolean) {
  const recent = await recentSavor(entry.userId, entry.id);
  const llm = await generateJSON<SavorLLMOutput>(
    buildSavorPrompt({ entryText: text, mood: maskPII(describeMoods(moods)), ...recent }),
    { systemInstruction: SAVOR_SYSTEM_INSTRUCTION, schema: SAVOR_SCHEMA, temperature: 0.5, maxOutputTokens: 2048, timeoutMs: 20_000 }
  );
  if (llm.safety === "crisis") throw new CrisisError();
  const r = resolveSavorReflection(llm, text, recent);
  if (!r) throw new Error("Savor: no valid lens in model output");

  const log: SavorLog = {
    acknowledgment: clean(r.acknowledgment, 220),
    question: cleanQuestion(r.question),
    evidence,
    switched,
    variantId: r.variantId,
  };
  const data = {
    lensId: r.lensId,
    lensStatement: r.lensStatement,
    angle: r.angle,
    frameworkIds: r.frameworkIds,
    reflectionLog: log as unknown as Prisma.InputJsonValue,
    confirmedAnswer: null,
    confirmedText: null,
    confirmedAt: null,
  };
  await prisma.savorResult.upsert({ where: { entryId: entry.id }, create: { entryId: entry.id, ...data }, update: data });
}

async function makeReframe(
  entry: FullEntry, text: string, moods: Moods | null, routing: Routing | null, tone: FeedbackTone, switched: boolean
) {
  let chunks: BookChunk[] = [];
  try {
    chunks = await searchBooks(text);
  } catch (err) {
    console.error("[reflect] book search failed", (err as Error).message); // 책 근거가 없어도 답변은 낸다
  }
  const hard = routing?.hard.map((p) => p.quote) ?? [];
  const llm = await generateJSON<ReframeLLMOutput>(
    buildReframePrompt({ text, moods: maskPII(describeMoods(moods)), tags: entry.tags.map(maskPII), hard, chunks }),
    { systemInstruction: reframeInstruction(tone), schema: REFRAME_SCHEMA, temperature: 0.5, maxOutputTokens: 2048, timeoutMs: 20_000 }
  );
  if (llm.safety === "crisis") throw new CrisisError();
  const view = clean(llm.view, 380);
  if (!view) throw new Error("Reframe: empty view");

  const chunk = chunks.find((c) => c.id === llm.referenceId); // 모델이 지어낸 id는 버린다
  const idea = clean(llm.keyIdea, 260);
  const log: ReframeLog = {
    version: REFRAME_VERSION,
    view,
    question: cleanQuestion(llm.question),
    clue: routing?.good[0]?.quote ?? null,
    evidence: hard.slice(0, 2),
    switched,
    book: chunk && idea
      ? { id: chunk.id, label: displayLabel(chunk.distortionType), idea, source: { text: `${chunk.source.title}, ${chunk.source.author}` } }
      : null,
    reflectionAnswer: null,
  };
  const data = {
    entrySummary: clean(llm.acknowledgment, 220),
    bookInsights: log as unknown as Prisma.InputJsonValue,
    confirmedText: null,
    confirmedAt: null,
  };
  await prisma.cBTInsight.upsert({ where: { entryId: entry.id }, create: { entryId: entry.id, ...data }, update: data });
}

/**
 * @param switchTo 사용자가 "다른 쪽으로 볼래요"를 눌렀을 때의 방향. 없으면 앱이 고른다.
 * 위기 표현이 있으면 crisisFlag를 저장하고 CrisisError를 던진다.
 */
export async function reflect(entry: FullEntry, tone: FeedbackTone, switchTo?: ReflectDirection): Promise<Reflection> {
  if (entry.crisisFlag) throw new CrisisError();
  const text = maskPII(entry.content);
  const moods = (entry.checkIn?.emotionIntensities as Moods | null) ?? null;

  try {
    if (looksLikeCrisis(entry.content)) throw new CrisisError();

    const log = await prisma.reflectChoiceLog.findFirst({ where: { entryId: entry.id }, orderBy: { createdAt: "desc" } });
    let routing = (log?.routing as unknown as Routing | null) ?? null;
    if (!switchTo || !routing) routing = await routeDiary(text, moods);
    const direction = switchTo ?? routing.direction;
    const switched = Boolean(switchTo && switchTo !== routing.direction);

    if (direction === "SAVOR") {
      await makeSavor(entry, text, moods, routing.good.slice(0, 2).map((p) => p.quote), switched);
    } else {
      await makeReframe(entry, text, moods, routing, tone, switched);
    }

    const saved = await prisma.journalEntry.update({
      where: { id: entry.id },
      data: { direction, status: "COMPLETED" },
      include: ENTRY_INCLUDE,
    });
    const choice = {
      chosenDirection: routing.direction,
      finalDirection: switched ? direction : null,
      rejected: switched,
      rejectReason: switched ? "switched" : null,
      routing: routing as unknown as Prisma.InputJsonValue,
    };
    if (log) await prisma.reflectChoiceLog.update({ where: { id: log.id }, data: choice });
    else await prisma.reflectChoiceLog.create({ data: { ...choice, entryId: entry.id, userId: entry.userId } });

    return reflectionOf(saved)!;
  } catch (err) {
    if (err instanceof CrisisError) {
      await prisma.journalEntry.update({ where: { id: entry.id }, data: { crisisFlag: true } });
    }
    throw err;
  }
}
