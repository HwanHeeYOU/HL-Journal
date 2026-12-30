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
    if (!user || !ok) return fail("The email or password isn’t right.", 401);
    await startSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[login]", err);
    return fail("We couldn’t log you in. Please try again in a moment.", 500);
  }
}
