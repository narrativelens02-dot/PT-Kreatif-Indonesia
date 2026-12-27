import { NextResponse, type NextRequest } from "next/server";

import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can, isRole } from "@/lib/rbac";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/users/:id — ubah role anggota (ADMIN saja, tidak untuk diri sendiri).
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "user:manage")) {
    return NextResponse.json({ error: "Tidak punya izin mengatur role" }, { status: 403 });
  }

  const targetId = Number(id);
  if (targetId === user.id) {
    return NextResponse.json(
      { error: "Tidak boleh mengubah role akun sendiri" },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!isRole(body?.role)) {
    return NextResponse.json({ error: "Role tidak valid" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) return NextResponse.json({ error: "Anggota tidak ditemukan" }, { status: 404 });

  // Cegah hilangnya ADMIN terakhir (lockout).
  if (target.role === "ADMIN" && body.role !== "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "Minimal harus tersisa satu ADMIN" },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: targetId },
    data: { role: body.role },
    select: { id: true, name: true, email: true, role: true },
  });

  return NextResponse.json({ user: updated });
}

// DELETE /api/users/:id — hapus anggota (ADMIN saja, bukan diri sendiri).
// Tugas yang di-assign ke anggota ini menjadi tidak ber-assignee.
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;

  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "user:manage")) {
    return NextResponse.json({ error: "Tidak punya izin menghapus anggota" }, { status: 403 });
  }

  const targetId = Number(id);
  if (targetId === user.id) {
    return NextResponse.json({ error: "Tidak boleh menghapus akun sendiri" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) return NextResponse.json({ error: "Anggota tidak ditemukan" }, { status: 404 });

  await prisma.user.delete({ where: { id: targetId } });
  return NextResponse.json({ ok: true });
}
