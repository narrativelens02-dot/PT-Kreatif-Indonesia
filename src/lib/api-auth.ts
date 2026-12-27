import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { SESSION_COOKIE, verifySessionToken, type SessionPayload } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

// Helper untuk API routes: ambil session dari cookie, atau null bila tidak valid.
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

// Helper untuk API routes: wajib login; kembalikan session atau response 401.
export async function requireSession(): Promise<
  { session: SessionPayload; response: null } | { session: null; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      session: null,
      response: NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 }),
    };
  }
  return { session, response: null };
}

// Pastikan user masih ada di database (belum dihapus).
export async function resolveUser(session: SessionPayload) {
  return prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true },
  });
}
