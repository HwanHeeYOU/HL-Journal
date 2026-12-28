import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { maskPII } from "@/lib/utils";
import { looksLikeCrisis, CRISIS_RESOURCES } from "@/lib/crisis";
import { generateJSON } from "@/lib/gemini";
import {
  buildSavorPrompt,
  resolveSavorReflection,
  SAVOR_SCHEMA,
  SAVOR_SYSTEM_INSTRUCTION,
  type SavorLLMOutput,
} from "@/lib/savor-prompt";
import { sourcesFor } from "@/lib/lens-bank";

export const runtime = "nodejs";

const MAX_ENTRY_CHARS = 4000;
const MAX_CONTEXTS   = 10;

interface Body {
  entryId: string;
  entryText?: string;
  mood?: string;
  /** User hashtag contexts (from /api/context suggestions) */
  contexts?: string[];
  /** Force regeneration even if a result is stored */
  regenerate?: boolean;
  /** Recent savor history for variety (up to 8 entries) */
  recentLensIds?: string[];
  recentVariantIds?: string[];
  recentAngles?: string[];
}

/**
 * POST /api/savor
 *
 * Flow:
 *   1. Crisis re-check (server-side, rule-based) — blocks if flagged
 *   2. Return stored SavorResult if present and !regenerate
 *   3. PII mask → build prompt → Gemini → resolve lens from bank
 *   4. Persist SavorResult, return response
 *
 * Request:  Body (see above)
 * Response: SavorResponse
 */
export async function POST(req: NextRequest) {
  const body: Body | null = await req.json().catch(() => null);
  if (!body || typeof body.entryId !== "string") {
    return NextResponse.json({ error: "entryId is required" }, { status: 400 });
  }

  try {
    // ── 1. Load entry ─────────────────────────────────────────────────────────
    const entry = await prisma.journalEntry.findUnique({
      where: { id: body.entryId },
      include: { savorResult: true },
    });
    if (!entry) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    const entryText: string = body.entryText ?? entry.content;
    const mood: string      = body.mood ?? entry.mood;
    const contexts: string[] = Array.isArray(body.contexts)
      ? body.contexts.filter((c): c is string => typeof c === "string").slice(0, MAX_CONTEXTS)
      : entry.tags;

    // ── 2. Crisis re-check (server-side safety net) ───────────────────────────
    if (looksLikeCrisis(entryText)) {
      // Persist flag in background — do not await to keep response fast
      prisma.journalEntry
        .update({ where: { id: entry.id }, data: { crisisFlag: true } })
        .catch(() => console.error("[savor] failed to persist crisisFlag"));

      return NextResponse.json(
        { crisisFlag: true, resources: CRISIS_RESOURCES },
        { status: 200 }
      );
    }

    // ── 3. Return stored result ───────────────────────────────────────────────
    if (entry.savorResult && !body.regenerate) {
      return NextResponse.json(toResponse(entry.savorResult));
    }

    // ── 4. PII mask ───────────────────────────────────────────────────────────
    const safeText = maskPII(entryText.trim()).slice(0, MAX_ENTRY_CHARS);
    const safeContexts = contexts.map((c) => maskPII(c.trim())).filter(Boolean);

    // ── 5. Gemini call ────────────────────────────────────────────────────────
    const llm = await generateJSON<SavorLLMOutput>(
      buildSavorPrompt({
        entryText: safeContexts.length
          ? `${safeText}\nContext: ${safeContexts.join(", ")}`
          : safeText,
        mood,
        recentAngles:  body.recentAngles,
        recentLensIds: body.recentLensIds,
      }),
      {
        systemInstruction: SAVOR_SYSTEM_INSTRUCTION,
        schema: SAVOR_SCHEMA,
        temperature: 0.5,
        maxOutputTokens: 1024,
        timeoutMs: 15_000,
      }
    );

    // ── 6. Lens bank resolution ───────────────────────────────────────────────
    if (llm.safety === "crisis") {
      return NextResponse.json(
        { crisisFlag: true, resources: CRISIS_RESOURCES },
        { status: 200 }
      );
    }

    const reflection = resolveSavorReflection(llm, safeText, {
      recentLensIds:   body.recentLensIds,
      recentVariantIds: body.recentVariantIds,
    });

    if (!reflection) {
      return NextResponse.json(
        { error: "Could not generate a Savor reflection. Please try again." },
        { status: 502 }
      );
    }

    // ── 7. Build reflection log for storage ───────────────────────────────────
    const primaryOption = reflection.options[0];
    const reflectionLog = {
      question:        reflection.question,
      acknowledgment:  reflection.acknowledgment,
      angle:           reflection.angle,
      options: reflection.options.map((o) => ({
        label:        o.label,
        lensId:       o.lensId,
        lensStatement:o.lensStatement,
        frameworkIds: o.frameworkIds,
        sources:      sourcesFor(o.frameworkIds),
      })),
      primaryBasis:    reflection.primaryBasis,
      generatedAt:     new Date().toISOString(),
    };

    // ── 8. Persist ────────────────────────────────────────────────────────────
    const savorResult = await prisma.savorResult.upsert({
      where: { entryId: entry.id },
      create: {
        entryId:       entry.id,
        lensId:        primaryOption.lensId,
        lensStatement: primaryOption.lensStatement,
        angle:         reflection.angle,
        frameworkIds:  primaryOption.frameworkIds,
        reflectionLog: reflectionLog as object,
      },
      update: {
        lensId:        primaryOption.lensId,
        lensStatement: primaryOption.lensStatement,
        angle:         reflection.angle,
        frameworkIds:  primaryOption.frameworkIds,
        reflectionLog: reflectionLog as object,
      },
    });

    return NextResponse.json(toResponse(savorResult), { status: 200 });
  } catch (error) {
    console.error("[POST /api/savor]", error);
    return NextResponse.json(
      { error: "Savor reflection is temporarily unavailable. Please try again." },
      { status: 502 }
    );
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

type StoredSavor = {
  id: string;
  createdAt: Date;
  lensId: string;
  lensStatement: string;
  angle: string;
  frameworkIds: string[];
  reflectionLog: unknown;
  confirmedAnswer: string | null;
  entryId: string;
};

function toResponse(row: StoredSavor) {
  return {
    savorResultId:   row.id,
    entryId:         row.entryId,
    lensId:          row.lensId,
    lensStatement:   row.lensStatement,
    angle:           row.angle,
    frameworkIds:    row.frameworkIds,
    reflectionLog:   row.reflectionLog,
    confirmedAnswer: row.confirmedAnswer,
    generatedAt:     row.createdAt.toISOString(),
  };
}
