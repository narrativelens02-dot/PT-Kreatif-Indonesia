// GET  /api/kpi  — daftar skor KPI
//   MEMBER: hanya miliknya
//   MANAGER/HRD/ADMIN: semua atau filter userId/weekYear
// POST /api/kpi  — hitung & simpan skor KPI (Manager/Admin/HRD)
import { NextResponse, type NextRequest } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { isWeekFinalized } from "@/lib/finalization";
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

  if (await isWeekFinalized(weekYear)) {
    return NextResponse.json(
      { error: "Minggu ini sudah difinalisasi, data tidak bisa diubah" },
      { status: 409 }
    );
  }

  // Semua tugas milik karyawan beserta hasil yang dikirim sampai minggu ini
  const tasks = await prisma.task.findMany({
    where: {
      OR: [
        { assigneeId: targetUserId },
        { submissions: { some: { submittedBy: targetUserId, weekYear } } },
      ],
    },
    include: {
      submissions: {
        where: { submittedBy: targetUserId, weekYear: { lte: weekYear } },
        include: { review: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  // Deadline berlaku sampai akhir hari WIB (tanggal tersimpan sebagai 00:00 UTC)
  const deadline = (d: Date) => new Date(d.getTime() + 17 * 60 * 60 * 1000 - 1);
  const now = new Date();

  // Yang dinilai: tugas berdeadline minggu ini (sudah lewat atau sudah dikirim),
  // ditambah tugas yang hasilnya dikirim minggu ini
  const counted = tasks.filter(
    (t) =>
      t.submissions.some((s) => s.weekYear === weekYear) ||
      (t.dueDate !== null &&
        toWeekYear(t.dueDate) === weekYear &&
        (deadline(t.dueDate) < now || t.submissions.length > 0))
  );

  if (counted.length === 0) {
    return NextResponse.json(
      { error: "Belum ada tugas yang bisa dinilai untuk minggu ini" },
      { status: 400 }
    );
  }

  // Jangan hukum karyawan karena atasan belum mereview
  const waiting = counted.filter((t) => {
    const last = t.submissions.at(-1);
    return last && (!last.review || last.review.status === "PENDING");
  });
  if (waiting.length > 0) {
    return NextResponse.json(
      { error: `Masih ada ${waiting.length} tugas yang belum direview` },
      { status: 400 }
    );
  }

  // Satu review per tugas: pengiriman terakhir, hanya bila APPROVED
  const reviews = counted.flatMap((t) => {
    const review = t.submissions.at(-1)?.review;
    return review?.status === "APPROVED" ? [review] : [];
  });

  const avg = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  // Tugas yang tidak dikirim / masih revisi bernilai 0
  const ratio = reviews.length / counted.length;
  const score = (pick: (r: (typeof reviews)[number]) => number) =>
    Math.round(avg(reviews.map(pick)) * ratio);

  const breakdown = {
    quality:       score((r) => r.qualityScore),
    timeliness:    score((r) => r.timelinessScore),
    completeness:  score((r) => r.completenessScore),
    collaboration: score((r) => r.collaborationScore),
    initiative:    score((r) => r.initiativeScore),
    tasksTotal: counted.length,
    tasksDone: reviews.length,
    tasksLate: counted.filter((t) => {
      if (!t.dueDate) return false;
      const finished = t.completedAt ?? t.submissions[0]?.createdAt ?? now;
      return finished > deadline(t.dueDate);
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
