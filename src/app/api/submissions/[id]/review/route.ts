// POST /api/submissions/:id/review  — Manager buat/update review checklist
// GET  /api/submissions/:id/review  — ambil review untuk submission tertentu
import { NextResponse, type NextRequest } from "next/server";
import { requireSession, resolveUser } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { isWeekFinalized } from "@/lib/finalization";
import { can, isReviewStatus } from "@/lib/rbac";

type Params = { params: Promise<{ id: string }> };

function clamp(v: unknown, min = 0, max = 100): number {
  const n = Number(v);
  return Number.isNaN(n) ? 0 : Math.min(Math.max(Math.round(n), min), max);
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  const submission = await prisma.workSubmission.findUnique({
    where: { id: Number(id) },
    include: { review: true },
  });
  if (!submission) return NextResponse.json({ error: "Submission tidak ditemukan" }, { status: 404 });

  // MEMBER hanya boleh lihat review submission miliknya
  if (user.role === "MEMBER" && submission.submittedBy !== user.id) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  return NextResponse.json({ review: submission.review ?? null });
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { session, response } = await requireSession();
  if (!session) return response;
  const user = await resolveUser(session);
  if (!user) return NextResponse.json({ error: "User tidak ditemukan" }, { status: 401 });

  if (!can(user.role as "MANAGER", "review:create")) {
    return NextResponse.json({ error: "Hanya Manager/Admin yang dapat mereview" }, { status: 403 });
  }

  const submission = await prisma.workSubmission.findUnique({ where: { id: Number(id) } });
  if (!submission) return NextResponse.json({ error: "Submission tidak ditemukan" }, { status: 404 });

  if (await isWeekFinalized(submission.weekYear)) {
    return NextResponse.json(
      { error: "Minggu ini sudah difinalisasi, data tidak bisa diubah" },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => null);
  const qualityScore      = clamp(body?.qualityScore);
  const timelinessScore   = clamp(body?.timelinessScore);
  const completenessScore = clamp(body?.completenessScore);
  const collaborationScore = clamp(body?.collaborationScore);
  const initiativeScore   = clamp(body?.initiativeScore);
  const notes  = typeof body?.notes  === "string" ? body.notes.trim()   : "";
  const status = isReviewStatus(body?.status)      ? body.status        : "PENDING";

  const review = await prisma.checklistReview.upsert({
    where: { submissionId: submission.id },
    create: {
      submissionId: submission.id,
      reviewerId: user.id,
      qualityScore, timelinessScore, completenessScore, collaborationScore, initiativeScore,
      notes, status,
    },
    update: {
      reviewerId: user.id,
      qualityScore, timelinessScore, completenessScore, collaborationScore, initiativeScore,
      notes, status,
    },
    include: {
      reviewer: { select: { id: true, name: true } },
      submission: { include: { employee: { select: { id: true, name: true } } } },
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
