import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fail, normalizeEmail, startSession, verifyPassword } from "@/lib/auth";

/** POST /api/auth/login { email, password } */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";

  try {
    const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
    const ok = await verifyPassword(password, user?.passwordHash);
    if (!user || !ok) return fail("이메일이나 비밀번호가 맞지 않아요.", 401);
    await startSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[login]", err);
    return fail("로그인하지 못했어요. 잠시 후 다시 시도해주세요.", 500);
  }
}
