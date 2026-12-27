import { NextResponse } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { toWeekYear } from "@/lib/rbac";

export async function GET() {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const scopeAll = ["ADMIN", "MANAGER", "HRD"].includes(user.role);
  const currentWeek = toWeekYear();

  const projects = scopeAll
    ? await prisma.project.findMany({ select: { id: true } })
    : await prisma.project.findMany({
        where: { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] },
        select: { id: true },
      });

  const projectIds = projects.map((p) => p.id);
  const taskFilter = scopeAll ? {} : { projectId: { in: projectIds } };

  const [totalTasks, doneTasks, inProgressTasks,
         totalSubmissions, pendingReviews, myKpi] = await Promise.all([
    prisma.task.count({ where: taskFilter }),
    prisma.task.count({ where: { status: "DONE",        ...taskFilter } }),
    prisma.task.count({ where: { status: "IN_PROGRESS", ...taskFilter } }),

    // Submission: privileged lihat semua, member lihat sendiri
    scopeAll
      ? prisma.workSubmission.count()
      : prisma.workSubmission.count({ where: { submittedBy: user.id } }),

    // Review pending (hanya untuk Manager/Admin)
    scopeAll && user.role !== "HRD"
      ? prisma.checklistReview.count({ where: { status: "PENDING" } })
      : Promise.resolve(0),

    // Skor KPI minggu ini milik user (semua role)
    prisma.kpiScore.findFirst({
      where: { userId: user.id, weekYear: currentWeek },
      select: { finalScore: true, rawScore: true, bonus: true, weekYear: true },
    }),
  ]);

  // Extra untuk HRD/Admin: jumlah karyawan & skor rata-rata minggu ini
  let avgKpiThisWeek: number | null = null;
  let totalEmployees: number | null = null;
  if (scopeAll) {
    const weekScores = await prisma.kpiScore.findMany({
      where: { weekYear: currentWeek },
      select: { finalScore: true },
    });
    totalEmployees = await prisma.user.count({ where: { role: "MEMBER" } });
    avgKpiThisWeek = weekScores.length > 0
      ? Math.round((weekScores.reduce((a, b) => a + b.finalScore, 0) / weekScores.length) * 10) / 10
      : null;
  }

  return NextResponse.json({
    totalProjects: projects.length,
    totalTasks,
    doneTasks,
    inProgressTasks,
    totalSubmissions,
    pendingReviews,
    myKpi,
    avgKpiThisWeek,
    totalEmployees,
    currentWeek,
  });
}
