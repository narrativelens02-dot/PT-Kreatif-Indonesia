import { NextResponse, type NextRequest } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can, isTaskPriority, isTaskStatus } from "@/lib/rbac";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/tasks/:id — ubah status/detail tugas.
// MEMBER hanya boleh mengubah status tugas miliknya.
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const task = await prisma.task.findUnique({ where: { id: Number(id) } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

  const canUpdate = can(user.role as "ADMIN", "task:update");
  // MEMBER hanya boleh mengubah status tugas yang di-assign ke dirinya.
  const canUpdateOwnStatus = task.assigneeId === user.id;
  if (!canUpdate && !canUpdateOwnStatus) {
    return NextResponse.json({ error: "Tidak punya izin mengubah tugas ini" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const data: Record<string, unknown> = {};

  if (isTaskStatus(body?.status)) {
    data.status = body.status;
    // Catat waktu selesai hanya saat status berpindah ke/dari DONE
    if (body.status === "DONE" && task.status !== "DONE") data.completedAt = new Date();
    if (body.status !== "DONE") data.completedAt = null;
  }

  // Field selain status (judul, deskripsi, prioritas, assignee, due date)
  // hanya boleh diubah oleh ADMIN/MANAGER.
  if (canUpdate) {
    if (isTaskPriority(body?.priority)) data.priority = body.priority;
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim();
    if (typeof body?.description === "string") data.description = body.description.trim();
    if (body?.assigneeId !== undefined) {
      const assigneeId = body.assigneeId === null ? null : Number(body.assigneeId);
      if (assigneeId !== null && !Number.isNaN(assigneeId)) {
        const member = await prisma.projectMember.findFirst({
          where: { projectId: task.projectId, userId: assigneeId },
        });
        if (!member) {
          return NextResponse.json(
            { error: "Assignee harus menjadi anggota proyek" },
            { status: 400 }
          );
        }
      }
      data.assigneeId = assigneeId;
    }
    if (body?.dueDate !== undefined) data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  }

  const updated = await prisma.task.update({
    where: { id: task.id },
    data,
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ task: updated });
}

// DELETE /api/tasks/:id — hapus tugas (MANAGER pemilik proyek, ADMIN).
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const task = await prisma.task.findUnique({ where: { id: Number(id) } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

  if (!can(user.role as "ADMIN", "task:delete")) {
    return NextResponse.json({ error: "Tidak punya izin menghapus tugas" }, { status: 403 });
  }

  await prisma.task.delete({ where: { id: task.id } });
  return NextResponse.json({ ok: true });
}
