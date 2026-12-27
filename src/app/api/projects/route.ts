import { NextResponse, type NextRequest } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/rbac";

// GET /api/projects — daftar proyek yang bisa dilihat user.
export async function GET() {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const scopeAll = user.role === "ADMIN" || user.role === "MANAGER";

  const projects = await prisma.project.findMany({
    where: scopeAll
      ? {}
      : { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] },
    include: {
      owner: { select: { id: true, name: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
      },
      _count: { select: { tasks: true, members: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ projects });
}

// POST /api/projects — buat proyek (ADMIN/MANAGER saja).
export async function POST(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "project:create")) {
    return NextResponse.json({ error: "Tidak punya izin membuat proyek" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";

  if (!name) {
    return NextResponse.json({ error: "Nama proyek wajib diisi" }, { status: 400 });
  }

  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: user.id,
      members: { create: [{ userId: user.id }] },
    },
    include: { owner: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ project }, { status: 201 });
}
