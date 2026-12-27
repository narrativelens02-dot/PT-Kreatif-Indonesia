import { NextResponse } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";

export async function GET() {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) {
    return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });
  }
  return NextResponse.json({ user });
}
