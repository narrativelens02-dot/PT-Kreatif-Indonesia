import { NextResponse, type NextRequest } from "next/server";
import { hashPassword } from "@/lib/auth";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { can, isRole } from "@/lib/rbac";

// GET /api/users — daftar seluruh anggota.
// ADMIN | MANAGER | HRD: semua user
// MEMBER: 403
export async function GET() {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (user.role === "MEMBER") {
    return NextResponse.json({ error: "Tidak punya akses melihat daftar tim" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, createdAt: true,
      _count: { select: { assignedTasks: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const doneCounts = await prisma.task.groupBy({
    by: ["assigneeId"],
    where: { status: "DONE", assigneeId: { not: null } },
    _count: { _all: true },
  });
  const doneMap = new Map(doneCounts.map((row) => [row.assigneeId, row._count._all]));

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt,
      totalTasks: u._count.assignedTasks,
      doneTasks: doneMap.get(u.id) ?? 0,
    })),
  });
}

// POST /api/users — tambah anggota baru.
// ADMIN: semua role termasuk HRD
// HRD: hanya bisa buat MEMBER
export async function POST(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "ADMIN", "user:manage")) {
    return NextResponse.json({ error: "Tidak punya izin menambah anggota" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name     = typeof body?.name     === "string" ? body.name.trim()                   : "";
  const email    = typeof body?.email    === "string" ? body.email.trim().toLowerCase()    : "";
  const password = typeof body?.password === "string" ? body.password                      : "";
  let   role     = isRole(body?.role)                 ? body.role                          : "MEMBER";

  // HRD hanya boleh membuat akun MEMBER
  if (user.role === "HRD" && role !== "MEMBER") role = "MEMBER";

  if (!name || !email || !password) {
    return NextResponse.json({ error: "Nama, email, dan password wajib diisi" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Format email tidak valid" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password minimal 8 karakter" }, { status: 400 });
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });
  }

  const created = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role },
    select: { id: true, name: true, email: true, role: true },
  });

  return NextResponse.json({ user: created }, { status: 201 });
}
