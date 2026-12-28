/**
 * POST /api/reframe
 *
 * Socratic CBT feedback grounded in Pinecone (Burns, Beck, Carnegie).
 * This is the "Reframe" direction of the two-direction journaling flow.
 *
 * Differences from the original /api/insight:
 *   - Server-side crisis re-check via looksLikeCrisis() before any AI call
 *   - Accepts the same body shape so the client can call either endpoint
 *
 * The original /api/insight is intentionally left unchanged for
 * backward compatibility with existing saved entries.
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { maskPII } from "@/lib/utils";
import { looksLikeCrisis, CRISIS_RESOURCES } from "@/lib/crisis";
import { generateJSON } from "@/lib/gemini";
import { queryCBTChunks } from "@/lib/pinecone";
import { displayLabel, isEnglish, knowledgeKind } from "@/lib/knowledge";
import {
  FEEDBACK_SCHEMA,
  buildFeedbackPrompt,
  systemInstructionFor,
  type FeedbackLLMOutput,
  type FeedbackTone,
} from "@/lib/prompts";
import {
  INSIGHT_FORMAT_VERSION,
  type BookChunk,
  type BookInsight,
  type InsightResponse,
} from "@/types";

export const runtime = "nodejs";

const MAX_ENTRY_CHARS = 6000;
const MAX_CONTEXTS   = 10;
const TOP_K          = 3;
const MIN_SCORE      = 0.5;
const MAX_ANSWER_CHARS = 280;

interface Body {
  entryId?: string;
  entryText?: string;
  mood?: string;
  contexts?: string[];
  regenerate?: boolean;
  tone?: FeedbackTone;
}

export async function POST(req: NextRequest) {
  const body: Body | null = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    let { entryText, mood, contexts } = body;

    const entry = body.entryId
      ? await prisma.journalEntry.findUnique({
          where: { id: body.entryId },
          include: { insight: true },
        })
      : null;

    if (body.entryId && !entry) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    entryText ??= entry?.content;
    mood      ??= entry?.mood ?? "NotSure";
    contexts  ??= entry?.tags ?? [];

    if (typeof entryText !== "string" || !entryText.trim()) {
      return NextResponse.json({ error: "entryText is required" }, { status: 400 });
    }

    // ── Crisis re-check (server-side safety net) ──────────────────────────────
    if (looksLikeCrisis(entryText)) {
      if (entry) {
        prisma.journalEntry
          .update({ where: { id: entry.id }, data: { crisisFlag: true } })
          .catch(() => console.error("[reframe] failed to persist crisisFlag"));
      }
      return NextResponse.json(
        { crisisFlag: true, resources: CRISIS_RESOURCES },
        { status: 200 }
      );
    }

    // ── Return stored CBT insight ─────────────────────────────────────────────
    if (entry?.insight && !body.regenerate) {
      const stored = parseStored(entry.insight.entrySummary, entry.insight.bookInsights);
      if (stored) return NextResponse.json(stored);
    }

    // ── PII mask ──────────────────────────────────────────────────────────────
    const safeText = maskPII(entryText.trim()).slice(0, MAX_ENTRY_CHARS);
    const safeContexts = (Array.isArray(contexts) ? contexts : [])
      .filter((c): c is string => typeof c === "string")
      .map((c) => maskPII(c.trim()))
      .filter(Boolean)
      .slice(0, MAX_CONTEXTS);

    // ── Pinecone retrieval ────────────────────────────────────────────────────
    const query = safeContexts.length
      ? `${safeText}\nContext: ${safeContexts.join(", ")}`
      : safeText;

    let chunks: BookChunk[] = [];
    try {
      chunks = await queryCBTChunks(query, TOP_K, MIN_SCORE);
    } catch (err) {
      console.error("[reframe] retrieval failed", err);
    }

    // ── Gemini call ───────────────────────────────────────────────────────────
    const llm = await generateJSON<FeedbackLLMOutput>(
      buildFeedbackPrompt({ entryText: safeText, mood, contexts: safeContexts, chunks }),
      {
        systemInstruction: systemInstructionFor(body.tone === "gentle" ? "gentle" : "sharp"),
        schema: FEEDBACK_SCHEMA,
        temperature: 0.5,
        maxOutputTokens: 2048,
        timeoutMs: 12_000,
      }
    );

    const response = toResponse(llm, chunks, safeText);

    // ── Persist ───────────────────────────────────────────────────────────────
    if (entry) {
      const { entrySummary, ...rest } = response;
      await prisma.cBTInsight.upsert({
        where: { entryId: entry.id },
        create: { entryId: entry.id, entrySummary, bookInsights: rest as object },
        update: { entrySummary, bookInsights: rest as object },
      });
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("[POST /api/reframe]", error);
    return NextResponse.json(
      { error: "AI feedback is temporarily unavailable. Please try again." },
      { status: 502 }
    );
  }
}

/**
 * PATCH /api/reframe  { entryId, answer }
 * Saves the user's one-line answer to the reflection question.
 * (Mirrors PATCH /api/insight for the new route.)
 */
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const entryId = typeof body?.entryId === "string" ? body.entryId : null;
  const answer  = typeof body?.answer  === "string"
    ? body.answer.replace(/\s+/g, " ").trim()
    : null;

  if (!entryId || answer === null) {
    return NextResponse.json({ error: "entryId and answer are required" }, { status: 400 });
  }
  if (answer.length > MAX_ANSWER_CHARS) {
    return NextResponse.json(
      { error: `Keep it under ${MAX_ANSWER_CHARS} characters.` },
      { status: 400 }
    );
  }

  try {
    const insight = await prisma.cBTInsight.findUnique({ where: { entryId } });
    if (!insight) {
      return NextResponse.json(
        { error: "No reflection for this entry yet" },
        { status: 404 }
      );
    }

    const rest = (insight.bookInsights ?? {}) as Record<string, unknown>;
    const reflectionAnswer = answer || null;
    await prisma.cBTInsight.update({
      where: { entryId },
      data: { bookInsights: { ...rest, reflectionAnswer } as object },
    });
    return NextResponse.json({ reflectionAnswer });
  } catch (error) {
    console.error("[PATCH /api/reframe]", error);
    return NextResponse.json(
      { error: "Couldn't save your answer. Please try again." },
      { status: 500 }
    );
  }
}

// ── Helpers (identical to /api/insight — kept local to avoid coupling) ────────

const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;
const clean = (s: string | undefined | null) =>
  (s ?? "").replace(EMOJI, "").replace(/\s+/g, " ").trim();

function firstSentences(s: string, n: number): string {
  const parts = s.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [s];
  return parts.slice(0, n).join(" ").replace(/\s+/g, " ").trim();
}

function toResponse(
  llm: FeedbackLLMOutput,
  chunks: BookChunk[],
  entryText: string
): InsightResponse {
  const byId = new Map(chunks.map((c) => [c.id, c]));
  const entryNorm = normalize(entryText);

  const insights: BookInsight[] = [];
  for (const item of llm.insights ?? []) {
    const chunk = byId.get(item.referenceId);
    if (!chunk) continue;

    const evidence = clean(item.evidence);
    const question =
      firstSentences(clean(item.reflectionQuestion), 1) ||
      (chunk.socraticQuestions ?? []).find(isEnglish) ||
      "";

    insights.push({
      chunk,
      kind: knowledgeKind(chunk),
      label: displayLabel(chunk.distortionType),
      keyIdea: firstSentences(clean(item.keyIdea), 1),
      evidence:
        evidence && entryNorm.includes(normalize(evidence)) ? evidence : null,
      whyItRelates: firstSentences(clean(item.whyItRelates), 2),
      reflectionQuestion: question,
    });
    break; // one card only
  }

  return {
    version: INSIGHT_FORMAT_VERSION,
    entrySummary: firstSentences(clean(llm.entrySummary), 1),
    insights,
    safetyNote: clean(llm.safetyNote) || null,
    reflectionAnswer: null,
    generatedAt: new Date().toISOString(),
  };
}

function parseStored(entrySummary: string, json: unknown): InsightResponse | null {
  const rest = json as Partial<InsightResponse> | null;
  if (!rest || rest.version !== INSIGHT_FORMAT_VERSION || !Array.isArray(rest.insights)) {
    return null;
  }
  return {
    version: INSIGHT_FORMAT_VERSION,
    entrySummary,
    insights: rest.insights,
    safetyNote: rest.safetyNote ?? null,
    reflectionAnswer: rest.reflectionAnswer ?? null,
    generatedAt: rest.generatedAt ?? new Date().toISOString(),
  };
}
