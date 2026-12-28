import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { maskPII } from "@/lib/utils";
import { looksLikeCrisis, CRISIS_RESOURCES } from "@/lib/crisis";

export const runtime = "nodejs";

interface Body {
  entryText: string;
  /** If provided, persists crisisFlag on the entry record */
  entryId?: string;
}

/**
 * POST /api/crisis-check
 *
 * Runs the rule-based crisis filter BEFORE any AI call.
 * Always responds quickly (no LLM, no Pinecone).
 *
 * Request:  { entryText: string, entryId?: string }
 * Response: { crisisFlag: boolean, resources?: CrisisResource[] }
 */
export async function POST(req: NextRequest) {
  const body: Body | null = await req.json().catch(() => null);
  if (!body || typeof body.entryText !== "string") {
    return NextResponse.json({ error: "entryText is required" }, { status: 400 });
  }

  // Run filter on raw text (PII mask not needed — no external call)
  const crisisFlag = looksLikeCrisis(body.entryText);

  // Persist the flag on the entry if entryId is provided
  if (body.entryId && typeof body.entryId === "string") {
    try {
      await prisma.journalEntry.update({
        where: { id: body.entryId },
        data: { crisisFlag },
      });
    } catch {
      // Non-fatal: flag persistence failure must not block the response
      console.error("[POST /api/crisis-check] failed to persist crisisFlag");
    }
  }

  if (crisisFlag) {
    return NextResponse.json({ crisisFlag: true, resources: CRISIS_RESOURCES });
  }

  return NextResponse.json({ crisisFlag: false });
}
