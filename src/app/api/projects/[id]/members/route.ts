import { NextResponse, type NextRequest } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/rbac";
import type { SessionPayload } from "@/lib/jwt";

type Params = { params: Promise<{ id: string }> };

// Helper izin pengelolaan anggota proyek: ADMIN, atau MANAGER pemilik proyek.
async function authorizeProjectManage(
  session: SessionPayload,
  projectId: number
): Promise<
  | { ok: true; project: { id: number; ownerId: number } }
  | { ok: false; error: string; status: number }
> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, ownerId: true },
  });
  if (!project) return { ok: false, error: "Proyek tidak ditemukan", status: 404 };

  const user = await resolveUser(session);
  if (!user) return { ok: false, error: "User tidak ditemukan", status: 401 };

  const isAdmin = user.role === "ADMIN";
  const isOwnerManager = can(user.role as "ADMIN", "project:update") && project.ownerId === user.id;
  if (!isAdmin && !isOwnerManager) {
    return {
      ok: false,
      error: "Tidak punya izin mengelola anggota proyek ini",
      status: 403,
    };
  }
  return { ok: true, project };
}

// POST /api/projects/:id/members — tambah anggota proyek berdasarkan email user.
export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const projectId = Number(id);
  const auth = await authorizeProjectManage(session, projectId);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!email) {
    return NextResponse.json({ error: "Email anggota wajib diisi" }, { status: 400 });
  }

  const member = await prisma.user.findUnique({ where: { email } });
  if (!member) {
    return NextResponse.json(
      { error: "User dengan email tersebut belum terdaftar" },
      { status: 404 }
    );
  }

  const exists = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: member.id } },
  });
  if (exists) {
    return NextResponse.json({ error: "User sudah menjadi anggota proyek" }, { status: 409 });
  }

  await prisma.projectMember.create({ data: { projectId, userId: member.id } });
  return NextResponse.json(
    {
      member: {
        userId: member.id,
        name: member.name,
        email: member.email,
        role: member.role,
      },
    },
    { status: 201 }
  );
}

// DELETE /api/projects/:id/members?userId=X — keluarkan anggota dari proyek.
export async function DELETE(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const projectId = Number(id);
  const auth = await authorizeProjectManage(session, projectId);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const userId = Number(new URL(req.url).searchParams.get("userId"));
  if (Number.isNaN(userId)) {
    return NextResponse.json({ error: "Parameter userId tidak valid" }, { status: 400 });
  }

  if (userId === auth.project.ownerId) {
    return NextResponse.json(
      { error: "Pemilik proyek tidak dapat dikeluarkan" },
      { status: 400 }
    );
  }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  if (!membership) {
    return NextResponse.json({ error: "Anggota tidak terdaftar di proyek" }, { status: 404 });
  }

  // Tugas proyek ini yang di-assign ke anggota menjadi tidak ber-assignee.
  await prisma.$transaction([
    prisma.task.updateMany({
      where: { projectId, assigneeId: userId },
      data: { assigneeId: null },
    }),
    prisma.projectMember.delete({ where: { id: membership.id } }),
  ]);

  return NextResponse.json({ ok: true });
}
