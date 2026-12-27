// Utilitas JWT session — modul ringan yang aman dipakai baik di server
// Node.js maupun middleware (edge runtime). Jangan impor bcrypt di sini.

import { SignJWT, jwtVerify } from "jose";

import type { Role } from "@/lib/rbac";

export const SESSION_COOKIE = "pm_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

export interface SessionPayload {
  userId: number;
  email: string;
  role: Role;
}

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET belum diisi");
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.userId !== "number" || typeof payload.email !== "string") return null;
    return {
      userId: payload.userId as number,
      email: payload.email as string,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}
