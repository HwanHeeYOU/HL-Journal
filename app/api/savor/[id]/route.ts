import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const MAX_ANSWER_CHARS = 280;

/**
 * PATCH /api/savor/[id]
 *
 * Saves the user's one-line answer to the Savor reflection question.
 * [id] is the SavorResult.id (not the entry id).
 *
 * Request:  { answer: string }
 * Response: { confirmedAnswer: string | null }
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json().catch(() => null);
  const answer =
    typeof body?.answer === "string"
      ? body.answer.replace(/\s+/g, " ").trim()
      : null;

  if (answer === null) {
    return NextResponse.json({ error: "answer is required" }, { status: 400 });
  }
  if (answer.length > MAX_ANSWER_CHARS) {
    return NextResponse.json(
      { error: `Keep it under ${MAX_ANSWER_CHARS} characters.` },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.savorResult.findUnique({
      where: { id: params.id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Savor result not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.savorResult.update({
      where: { id: params.id },
      data: { confirmedAnswer: answer || null },
    });

    return NextResponse.json({ confirmedAnswer: updated.confirmedAnswer });
  } catch (error) {
    console.error("[PATCH /api/savor/[id]]", error);
    return NextResponse.json(
      { error: "Could not save your answer. Please try again." },
      { status: 500 }
    );
  }
}
