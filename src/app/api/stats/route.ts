import { NextResponse } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

// Statistik dashboard: total proyek, total tugas, tugas selesai (DONE),
// dan tugas sedang dikerjakan (IN_PROGRESS).
// ADMIN/MANAGER melihat statistik semua proyek; MEMBER hanya proyek/tugas
// tempat dia menjadi anggota/assignee.
export async function GET() {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const scopeAll = user.role === "ADMIN" || user.role === "MANAGER";

  const projects = scopeAll
    ? await prisma.project.findMany({ select: { id: true } })
    : await prisma.project.findMany({
        where: { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] },
        select: { id: true },
      });

  const projectIds = projects.map((p) => p.id);

  const memberTaskFilter = { projectId: { in: projectIds } };
  const [totalTasks, doneTasks, inProgressTasks] = await Promise.all([
    prisma.task.count({ where: scopeAll ? {} : memberTaskFilter }),
    prisma.task.count({
      where: { status: "DONE", ...(scopeAll ? {} : memberTaskFilter) },
    }),
    prisma.task.count({
      where: { status: "IN_PROGRESS", ...(scopeAll ? {} : memberTaskFilter) },
    }),
  ]);

  return NextResponse.json({
    totalProjects: projects.length,
    totalTasks,
    doneTasks,
    inProgressTasks,
  });
}
