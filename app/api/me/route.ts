import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  MIN_PASSWORD, cleanName, endOtherSessions, endSession, fail, getUser, hashPassword, unauthorized, verifyPassword,
} from "@/lib/auth";
import { ACCESSORIES, ROOM_ITEMS } from "@/lib/mongle-closet";
import { SKINS } from "@/lib/mongle";
import { SAMPLE_DOMAIN } from "@/lib/sample";
import type { Me } from "@/types/journal";

const pick = (raw: unknown, allowed: string[]) =>
  Array.isArray(raw) ? [...new Set(raw.filter((v): v is string => allowed.includes(v)))] : undefined;

/** GET /api/me — 로그인한 사람과 몽글 상태. 로그인 전이면 null */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json(null);
  const m = await prisma.mongleProfile.findUnique({ where: { userId: user.id } });
  const me: Me = {
    id: user.id,
    name: user.name ?? "Me",
    email: user.email ?? "",
    isSample: Boolean(user.email?.endsWith(SAMPLE_DOMAIN)),
    mongle: {
      skinId: m?.skinId ?? "",
      equippedIds: m?.equippedIds ?? [],
      hiddenRoom: m?.hiddenRoom ?? [],
      customMode: m?.customMode ?? false,
    },
  };
  return NextResponse.json(me);
}

/** PATCH /api/me { name?, password?: { current, next }, mongle? } */
export async function PATCH(req: NextRequest) {
  const user = await getUser();
  if (!user) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body) return fail("We couldn’t read that request.");

  if (body.name !== undefined) {
    const name = cleanName(body.name);
    if (!name) return fail("Please enter your name.");
    await prisma.user.update({ where: { id: user.id }, data: { name } });
  }

  if (body.password) {
    const next = typeof body.password.next === "string" ? body.password.next : "";
    if (!(await verifyPassword(String(body.password.current ?? ""), user.passwordHash))) {
      return fail("The current password isn’t right.", 403);
    }
    if (next.length < MIN_PASSWORD || next.length > 200) return fail(`Please use a password of at least ${MIN_PASSWORD} characters.`);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
    await endOtherSessions(user.id);
  }

  if (body.mongle) {
    const data = {
      skinId: SKINS.some((s) => s.id === body.mongle.skinId) ? (body.mongle.skinId as string) : undefined,
      equippedIds: pick(body.mongle.equippedIds, ACCESSORIES.map((a) => a.id)),
      hiddenRoom: pick(body.mongle.hiddenRoom, ROOM_ITEMS.map((r) => r.id)),
      customMode: typeof body.mongle.customMode === "boolean" ? body.mongle.customMode : undefined,
    };
    await prisma.mongleProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  }
  return NextResponse.json({ ok: true });
}

/** DELETE /api/me — 계정과 모든 기록을 지운다 */
export async function DELETE() {
  const user = await getUser();
  if (!user) return unauthorized();
  await endSession();
  await prisma.user.delete({ where: { id: user.id } });
  return NextResponse.json({ ok: true });
}
