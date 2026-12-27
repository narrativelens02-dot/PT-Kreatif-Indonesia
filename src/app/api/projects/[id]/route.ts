import { NextResponse, type NextRequest } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/rbac";

type Params = { params: Promise<{ id: string }> };

async function loadProject(id: number) {
  return prisma.project.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true } },
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      tasks: {
        include: {
          assignee: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

// GET /api/projects/:id — detail proyek beserta tugasnya.
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  const project = await loadProject(Number(id));
  if (!project) return NextResponse.json({ error: "Proyek tidak ditemukan" }, { status: 404 });

  const scopeAll = user?.role === "ADMIN" || user?.role === "MANAGER";
  const isMember = project.members.some((m) => m.userId === session.userId) || project.ownerId === session.userId;
  if (!scopeAll && !isMember) {
    return NextResponse.json({ error: "Tidak punya akses ke proyek ini" }, { status: 403 });
  }

  return NextResponse.json({ project });
}

// PATCH /api/projects/:id — ubah nama/deskripsi (MANAGER pemilik, ADMIN).
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const project = await prisma.project.findUnique({ where: { id: Number(id) } });
  if (!project) return NextResponse.json({ error: "Proyek tidak ditemukan" }, { status: 404 });

  const isAdmin = user.role === "ADMIN";
  const canUpdate = can(user.role as "ADMIN", "project:update");
  if (!isAdmin && !(canUpdate && project.ownerId === user.id)) {
    return NextResponse.json({ error: "Tidak punya izin mengubah proyek ini" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const data: { name?: string; description?: string } = {};
  if (typeof body?.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body?.description === "string") data.description = body.description.trim();

  const updated = await prisma.project.update({
    where: { id: project.id },
    data,
    include: { owner: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ project: updated });
}

// DELETE /api/projects/:id — hapus proyek (ADMIN saja).
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "project:delete")) {
    return NextResponse.json({ error: "Tidak punya izin menghapus proyek" }, { status: 403 });
  }

  const project = await prisma.project.findUnique({ where: { id: Number(id) } });
  if (!project) return NextResponse.json({ error: "Proyek tidak ditemukan" }, { status: 404 });

  await prisma.project.delete({ where: { id: project.id } });
  return NextResponse.json({ ok: true });
}
