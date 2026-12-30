import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, getUser, unauthorized } from "@/lib/auth";
import { CrisisError, reflect } from "@/lib/reflect";
import { ENTRY_INCLUDE, toEntry, type ReframeLog } from "@/lib/entries";
import type { Prisma } from "@prisma/client";

export const runtime = "nodejs";
export const maxDuration = 60;

const findOwn = (id: unknown, userId: string) =>
  typeof id === "string"
    ? prisma.journalEntry.findFirst({ where: { id, userId }, include: ENTRY_INCLUDE })
    : null;

/**
 * POST /api/reflect { entryId, tone?, switchTo?, again? }
 * 일기 하나에 답변 하나. 방향은 앱이 고르고, switchTo가 있을 때만 사용자의 선택을 따른다.
 * 이미 답변이 있으면 그대로 돌려준다. 일기를 고쳐 새 답변이 필요할 때만 again을 보낸다.
 * → { entry } 또는 { crisis: true }
 */
export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return unauthorized();
  const body = await req.json().catch(() => null);
  const entry = await findOwn(body?.entryId, user.id);
  if (!entry) return fail("We couldn’t find that entry.", 404);

  const switchTo = body.switchTo === "SAVOR" || body.switchTo === "REFRAME" ? body.switchTo : undefined;
  if (!switchTo && body.again !== true && toEntry(entry).reflection) return NextResponse.json({ entry: toEntry(entry) });

  try {
    await reflect(entry, body.tone === "sharp" ? "sharp" : "gentle", switchTo);
    const saved = await findOwn(entry.id, user.id);
    return NextResponse.json({ entry: toEntry(saved!) });
  } catch (err) {
    if (err instanceof CrisisError) return NextResponse.json({ crisis: true });
    console.error("[reflect]", err);
    return fail("We couldn’t write a reply right now. Your diary is saved.", 502);
  }
}

/** PATCH /api/reflect { entryId, text, reply? } — 마지막 검토에서 사용자가 확정한 문장을 저장한다 */
export async function PATCH(req: NextRequest) {
  const user = await getUser();
  if (!user) return unauthorized();
  const body = await req.json().catch(() => null);
  const entry = await findOwn(body?.entryId, user.id);
  const reflection = entry && toEntry(entry).reflection;
  if (!entry || !reflection) return fail("We couldn’t find that reply.", 404);

  const text = typeof body.text === "string" ? body.text.replace(/\s+/g, " ").trim().slice(0, 400) : "";
  if (!text) return fail("The text can’t be empty.");
  const reply = typeof body.reply === "string" ? body.reply.replace(/\s+/g, " ").trim().slice(0, 280) || null : reflection.reply;
  const confirmed = { confirmedText: text, confirmedAt: new Date() };

  if (reflection.direction === "SAVOR") {
    await prisma.savorResult.update({ where: { entryId: entry.id }, data: { ...confirmed, confirmedAnswer: reply } });
  } else {
    const log = entry.insight!.bookInsights as unknown as ReframeLog;
    await prisma.cBTInsight.update({
      where: { entryId: entry.id },
      data: { ...confirmed, bookInsights: { ...log, reflectionAnswer: reply } as unknown as Prisma.InputJsonValue },
    });
  }
  if (text !== reflection.body && !reflection.switched) {
    await prisma.reflectChoiceLog.updateMany({ where: { entryId: entry.id }, data: { rejected: true, rejectReason: "edited" } });
  }
  const saved = await findOwn(entry.id, user.id);
  return NextResponse.json({ entry: toEntry(saved!) });
}
