// GET  /api/kpi  — daftar skor KPI
//   MEMBER: hanya miliknya
//   MANAGER/HRD/ADMIN: semua atau filter userId/weekYear
// POST /api/kpi  — hitung & simpan skor KPI (Manager/Admin/HRD)
import { NextResponse, type NextRequest } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can, calculateKpi, toWeekYear } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const url = new URL(req.url);
  const weekYear  = url.searchParams.get("weekYear") ?? undefined;
  const userIdParam = url.searchParams.get("userId");

  const isPrivileged = can(user.role as "ADMIN", "kpi:view:all");
  const where: Record<string, unknown> = {};

  if (!isPrivileged) {
    where.userId = user.id;
  } else if (userIdParam) {
    where.userId = Number(userIdParam);
  }
  if (weekYear) where.weekYear = weekYear;

  const scores = await prisma.kpiScore.findMany({
    where,
    include: { user: { select: { id: true, name: true, role: true } } },
    orderBy: [{ weekYear: "desc" }, { finalScore: "desc" }],
  });

  return NextResponse.json({ scores });
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "kpi:calculate")) {
    return NextResponse.json({ error: "Tidak punya izin menghitung KPI" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const targetUserId = Number(body?.userId);
  const weekYear = typeof body?.weekYear === "string" ? body.weekYear : toWeekYear();

  if (Number.isNaN(targetUserId)) {
    return NextResponse.json({ error: "userId wajib diisi" }, { status: 400 });
  }

  // Ambil semua review yang sudah APPROVED untuk user & minggu ini
  const reviews = await prisma.checklistReview.findMany({
    where: {
      status: "APPROVED",
      submission: { submittedBy: targetUserId, weekYear },
    },
    include: {
      submission: { include: { task: true } },
    },
  });

  if (reviews.length === 0) {
    return NextResponse.json(
      { error: "Belum ada review APPROVED untuk minggu ini" },
      { status: 400 }
    );
  }

  // Rata-rata tiap dimensi dari semua review
  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const breakdown = {
    quality:       Math.round(avg(reviews.map((r) => r.qualityScore))),
    timeliness:    Math.round(avg(reviews.map((r) => r.timelinessScore))),
    completeness:  Math.round(avg(reviews.map((r) => r.completenessScore))),
    collaboration: Math.round(avg(reviews.map((r) => r.collaborationScore))),
    initiative:    Math.round(avg(reviews.map((r) => r.initiativeScore))),
    tasksDone: reviews.filter((r) => r.submission.task.status === "DONE").length,
    tasksLate: reviews.filter((r) => {
      const t = r.submission.task;
      return t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "DONE";
    }).length,
  };

  const { rawScore, bonus, finalScore } = calculateKpi(breakdown);

  const kpi = await prisma.kpiScore.upsert({
    where: { userId_weekYear: { userId: targetUserId, weekYear } },
    create: { userId: targetUserId, weekYear, rawScore, bonus, finalScore, breakdown },
    update: { rawScore, bonus, finalScore, breakdown },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ kpi }, { status: 201 });
}
