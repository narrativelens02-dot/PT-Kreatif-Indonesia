// GET /api/reports — laporan lengkap HRD/Admin/Manager
// Menggabungkan: semua user, KPI per minggu, submission, finalisasi
import { NextResponse, type NextRequest } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "report:view")) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const url = new URL(req.url);
  const weekYear = url.searchParams.get("weekYear") ?? undefined;

  const [users, kpiScores, submissions, finalizations] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    }),
    prisma.kpiScore.findMany({
      where: weekYear ? { weekYear } : {},
      include: { user: { select: { id: true, name: true } } },
      orderBy: [{ weekYear: "desc" }, { finalScore: "desc" }],
    }),
    prisma.workSubmission.findMany({
      where: weekYear ? { weekYear } : {},
      include: {
        employee: { select: { id: true, name: true } },
        task:     { select: { id: true, title: true, status: true } },
        review:   { select: { status: true, qualityScore: true, timelinessScore: true,
                               completenessScore: true, collaborationScore: true, initiativeScore: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.weeklyFinalization.findMany({
      include: { finalizer: { select: { id: true, name: true } } },
      orderBy: { weekYear: "desc" },
    }),
  ]);

  return NextResponse.json({ users, kpiScores, submissions, finalizations });
}
