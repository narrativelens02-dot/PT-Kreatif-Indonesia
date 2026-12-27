// POST /api/submissions  — karyawan kirim hasil pekerjaan
// GET  /api/submissions  — daftar submission (own untuk MEMBER, all untuk Manager/HRD/Admin)
import { NextResponse, type NextRequest } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { isWeekFinalized } from "@/lib/finalization";
import { toWeekYear } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const url = new URL(req.url);
  const weekYear = url.searchParams.get("weekYear") ?? undefined;
  const userIdParam = url.searchParams.get("userId");

  const isPrivileged = ["ADMIN", "MANAGER", "HRD"].includes(user.role);

  const where: Record<string, unknown> = {};
  if (!isPrivileged) where.submittedBy = user.id; // MEMBER hanya lihat miliknya
  else if (userIdParam) where.submittedBy = Number(userIdParam);
  if (weekYear) where.weekYear = weekYear;

  const submissions = await prisma.workSubmission.findMany({
    where,
    include: {
      task:     { select: { id: true, title: true, status: true, priority: true } },
      employee: { select: { id: true, name: true, role: true } },
      review:   true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ submissions });
}

export async function POST(req: NextRequest) {
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const taskId  = Number(body?.taskId);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  const fileUrl = typeof body?.fileUrl === "string" ? body.fileUrl.trim() : undefined;

  if (!content || Number.isNaN(taskId)) {
    return NextResponse.json({ error: "taskId dan content wajib diisi" }, { status: 400 });
  }

  // Pastikan task milik / di-assign ke user ini (kecuali privileged)
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

  const isPrivileged = ["ADMIN", "MANAGER"].includes(user.role);
  if (!isPrivileged && task.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Hanya assignee yang dapat mengirim hasil pekerjaan ini" },
      { status: 403 }
    );
  }

  const weekYear = toWeekYear();

  if (await isWeekFinalized(weekYear)) {
    return NextResponse.json(
      { error: "Minggu ini sudah difinalisasi, data tidak bisa diubah" },
      { status: 409 }
    );
  }

  const submission = await prisma.workSubmission.create({
    data: { taskId, submittedBy: user.id, content, fileUrl, weekYear },
    include: {
      task:     { select: { id: true, title: true } },
      employee: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ submission }, { status: 201 });
}
