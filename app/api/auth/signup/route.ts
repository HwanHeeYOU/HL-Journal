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

  if (!name) return fail("이름을 입력해주세요.");
  if (!email) return fail("이메일 주소를 다시 확인해주세요.");
  if (password.length < MIN_PASSWORD || password.length > 200) return fail(`비밀번호는 ${MIN_PASSWORD}자 이상 입력해주세요.`);

  try {
    const user = await prisma.user.create({ data: { email, name, passwordHash: await hashPassword(password) } });
    await startSession(user.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("이미 가입된 이메일이에요. 로그인해주세요.", 409);
    }
    console.error("[signup]", err);
    return fail("가입하지 못했어요. 잠시 후 다시 시도해주세요.", 500);
  }
}
