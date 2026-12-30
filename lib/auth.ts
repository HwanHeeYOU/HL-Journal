/**
 * 로그인 (v2) — 이메일·비밀번호 + 서버 세션
 *
 * 화면과 문구는 gratitude-lens에서 가져왔다. 원본은 Supabase Auth를 쓰지만,
 * 여기서는 키 없이도 로컬에서 돌아가도록 같은 Postgres에 사용자와 세션을 둔다.
 * 나중에 Supabase Auth로 바꾸려면 이 파일의 getUser()와 app/api/auth만 바꾸면 된다.
 * 모든 API는 요청 본문의 userId를 믿지 않고 여기서 얻은 사용자만 쓴다.
 */

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/db";

const COOKIE = "hl_session";
const DAYS = 30;
const KEY_LEN = 64;
export const MIN_PASSWORD = 8;

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFC"), salt, KEY_LEN, (err, key) => (err ? reject(err) : resolve(key)))
  );

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return ["scrypt", salt.toString("hex"), key.toString("hex")].join(":");
}

// 없는 이메일로 로그인해도 같은 시간이 걸리게 비교할 값
const DUMMY_HASH = ["scrypt", "0".repeat(32), "0".repeat(KEY_LEN * 2)].join(":");

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const [, saltHex, keyHex] = (stored ?? DUMMY_HASH).split(":");
  const actual = await derive(password, Buffer.from(saltHex, "hex"));
  return timingSafeEqual(actual, Buffer.from(keyHex, "hex")) && Boolean(stored);
}

export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DAYS * 86_400_000);
  await prisma.session.create({ data: { id: hashToken(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(COOKIE);
}

/** 지금 기기만 남기고 다른 로그인은 끊는다 (비밀번호를 바꿨을 때) */
export async function endOtherSessions(userId: string): Promise<void> {
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await prisma.session.deleteMany({ where: { userId, NOT: { id: hashToken(token) } } });
}

export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
}

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export const unauthorized = () => fail("Please log in.", 401);

export function normalizeEmail(raw: unknown): string | null {
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export const cleanName = (raw: unknown) =>
  typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, 20) : "";
