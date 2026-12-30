import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { MIN_PASSWORD, cleanName, fail, hashPassword, normalizeEmail, startSession } from "@/lib/auth";

/** POST /api/auth/signup { name, email, password } */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const name = cleanName(body?.name);
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name) return fail("Please enter your name.");
  if (!email) return fail("Please check the email address.");
  if (password.length < MIN_PASSWORD || password.length > 200) return fail(`Please use a password of at least ${MIN_PASSWORD} characters.`);

  try {
    const user = await prisma.user.create({ data: { email, name, passwordHash: await hashPassword(password) } });
    await startSession(user.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("This email already has an account. Please log in.", 409);
    }
    console.error("[signup]", err);
    return fail("We couldn’t create your account. Please try again in a moment.", 500);
  }
}
