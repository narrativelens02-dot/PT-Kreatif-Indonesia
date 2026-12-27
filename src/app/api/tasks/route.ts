import { NextResponse, type NextRequest } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can, isTaskPriority, isTaskStatus } from "@/lib/rbac";

// GET /api/tasks — daftar tugas (dengan filter opsional projectId & status).
export async function GET(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const scopeAll = user.role === "ADMIN" || user.role === "MANAGER";
  const url = new URL(req.url);
  const projectId = Number(url.searchParams.get("projectId"));
  const assigneeId = Number(url.searchParams.get("assigneeId"));
  const status = url.searchParams.get("status");

  const where: Record<string, unknown> = {};
  if (!Number.isNaN(projectId) && projectId > 0) where.projectId = projectId;
  if (!Number.isNaN(assigneeId) && assigneeId > 0) where.assigneeId = assigneeId;
  if (isTaskStatus(status)) where.status = status;
  if (!scopeAll) {
    where.project = {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
    };
  }

  const tasks = await prisma.task.findMany({
    where,
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ tasks });
}

// POST /api/tasks — buat tugas (MANAGER bisa di proyek miliknya, ADMIN di mana saja).
export async function POST(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "task:create")) {
    return NextResponse.json({ error: "Tidak punya izin membuat tugas" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const projectId = Number(body?.projectId);
  const assigneeId = body?.assigneeId ? Number(body.assigneeId) : null;
  const priority = isTaskPriority(body?.priority) ? body.priority : "MEDIUM";
  const status = isTaskStatus(body?.status) ? body.status : "TODO";
  const dueDate = body?.dueDate ? new Date(body.dueDate) : null;

  if (!title || Number.isNaN(projectId)) {
    return NextResponse.json({ error: "Judul dan proyek wajib diisi" }, { status: 400 });
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: { select: { userId: true } } },
  });
  if (!project) return NextResponse.json({ error: "Proyek tidak ditemukan" }, { status: 404 });

  if (user.role !== "ADMIN" && project.ownerId !== user.id) {
    return NextResponse.json(
      { error: "Hanya pemilik proyek yang dapat menambah tugas" },
      { status: 403 }
    );
  }

  if (assigneeId !== null) {
    const isProjectMember = project.members.some((m) => m.userId === assigneeId);
    if (!isProjectMember) {
      return NextResponse.json(
        { error: "Assignee harus menjadi anggota proyek" },
        { status: 400 }
      );
    }
  }

  const task = await prisma.task.create({
    data: { title, description, projectId, assigneeId, priority, status, dueDate, completedAt: status === "DONE" ? new Date() : null },
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ task }, { status: 201 });
}
