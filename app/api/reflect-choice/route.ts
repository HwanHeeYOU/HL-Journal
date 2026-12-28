import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ReflectDirection } from "@prisma/client";

export const runtime = "nodejs";

const VALID_DIRECTIONS: ReflectDirection[] = ["SAVOR", "REFRAME"];
const MAX_REASON_CHARS = 280;

interface Body {
  entryId: string;
  userId: string;
  /** Direction the user tapped first */
  chosenDirection: ReflectDirection;
  /** Direction after any correction — omit if unchanged */
  finalDirection?: ReflectDirection;
  /** True if the user switched away from the first AI suggestion */
  rejected?: boolean;
  rejectReason?: string;
}

/**
 * POST /api/reflect-choice
 *
 * Records the user's direction choice (and any rejection/correction) in
 * ReflectChoiceLog. Also sets JournalEntry.direction to the finalDirection
 * (or chosenDirection if final is not provided).
 *
 * This endpoint is fire-and-forget from the client's perspective:
 * the UI does not need to wait for it.
 *
 * Request:  Body (see above)
 * Response: { logId: string, entryDirection: ReflectDirection }
 */
export async function POST(req: NextRequest) {
  const body: Body | null = await req.json().catch(() => null);

  if (
    !body ||
    typeof body.entryId !== "string" ||
    typeof body.userId !== "string" ||
    !VALID_DIRECTIONS.includes(body.chosenDirection)
  ) {
    return NextResponse.json(
      { error: "entryId, userId, and a valid chosenDirection are required" },
      { status: 400 }
    );
  }

  const finalDirection: ReflectDirection =
    body.finalDirection && VALID_DIRECTIONS.includes(body.finalDirection)
      ? body.finalDirection
      : body.chosenDirection;

  const rejectReason =
    typeof body.rejectReason === "string"
      ? body.rejectReason.trim().slice(0, MAX_REASON_CHARS) || null
      : null;

  try {
    // Run both writes in a transaction so they succeed or fail together
    const [log] = await prisma.$transaction([
      prisma.reflectChoiceLog.create({
        data: {
          entryId:         body.entryId,
          userId:          body.userId,
          chosenDirection: body.chosenDirection,
          finalDirection,
          rejected:        body.rejected ?? false,
          rejectReason,
        },
      }),
      prisma.journalEntry.update({
        where: { id: body.entryId },
        data:  { direction: finalDirection },
      }),
    ]);

    return NextResponse.json(
      { logId: log.id, entryDirection: finalDirection },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/reflect-choice]", error);
    return NextResponse.json(
      { error: "Could not record your choice. Please try again." },
      { status: 500 }
    );
  }
}
