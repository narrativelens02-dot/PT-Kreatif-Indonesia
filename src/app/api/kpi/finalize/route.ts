// POST /api/kpi/finalize — Manager/HRD/Admin finalisasi minggu
// GET  /api/kpi/finalize — riwayat finalisasi
import { NextResponse, type NextRequest } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can, toWeekYear } from "@/lib/rbac";

export async function GET() {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "kpi:finalize") && !can(user.role as "ADMIN", "report:view")) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const history = await prisma.weeklyFinalization.findMany({
    include: { finalizer: { select: { id: true, name: true, role: true } } },
    orderBy: { weekYear: "desc" },
  });

  return NextResponse.json({ history });
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "kpi:finalize")) {
    return NextResponse.json({ error: "Hanya Admin/HRD yang dapat finalisasi" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const weekYear = typeof body?.weekYear === "string" ? body.weekYear : toWeekYear();
  const notes    = typeof body?.notes    === "string" ? body.notes.trim() : "";

  const existing = await prisma.weeklyFinalization.findUnique({ where: { weekYear } });
  if (existing) {
    return NextResponse.json(
      { error: `Minggu ${weekYear} sudah difinalisasi` },
      { status: 409 }
    );
  }

  const finalization = await prisma.weeklyFinalization.create({
    data: { weekYear, finalizedBy: user.id, notes },
    include: { finalizer: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ finalization }, { status: 201 });
}
