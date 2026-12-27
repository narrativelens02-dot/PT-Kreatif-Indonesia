import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    throw new Error("SEED_PASSWORD wajib diisi (minimal 8 karakter) sebelum menjalankan seed.");
  }
  const hash = await bcrypt.hash(seedPassword, 12);

  // ── Users ────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: "admin@kreatif.id" },
    update: {},
    create: { name: "Admin Kreatif", email: "admin@kreatif.id", passwordHash: hash, role: "ADMIN" },
  });
  const manager = await prisma.user.upsert({
    where: { email: "manager@kreatif.id" },
    update: {},
    create: { name: "Manager Budi", email: "manager@kreatif.id", passwordHash: hash, role: "MANAGER" },
  });
  const hrd = await prisma.user.upsert({
    where: { email: "hrd@kreatif.id" },
    update: {},
    create: { name: "HRD Ani", email: "hrd@kreatif.id", passwordHash: hash, role: "HRD" },
  });
  const member = await prisma.user.upsert({
    where: { email: "member@kreatif.id" },
    update: {},
    create: { name: "Member Sinta", email: "member@kreatif.id", passwordHash: hash, role: "MEMBER" },
  });

  // ── Project ──────────────────────────────────────────────────────────────
  let project = await prisma.project.findFirst({ where: { name: "Website Company Profile" } });
  if (!project) {
    project = await prisma.project.create({
      data: {
        name: "Website Company Profile",
        description: "Pembuatan website profil perusahaan PT Kreatif Indonesia.",
        ownerId: admin.id,
        members: {
          create: [
            { userId: admin.id },
            { userId: manager.id },
            { userId: member.id },
          ],
        },
      },
    });
  }

  // ── Tasks ─────────────────────────────────────────────────────────────────
  const tasks = await prisma.task.findMany({ where: { projectId: project.id } });
  let task1 = tasks.find((t) => t.title === "Desain wireframe homepage");
  let task2 = tasks.find((t) => t.title === "Implementasi halaman utama");
  let task3 = tasks.find((t) => t.title === "Setup hosting & domain");

  if (!task1) {
    task1 = await prisma.task.create({
      data: { title: "Desain wireframe homepage", status: "DONE", priority: "HIGH",
              projectId: project.id, assigneeId: member.id,
              dueDate: new Date(Date.now() - 7 * 86400000) },
    });
  }
  if (!task2) {
    task2 = await prisma.task.create({
      data: { title: "Implementasi halaman utama", status: "IN_PROGRESS", priority: "HIGH",
              projectId: project.id, assigneeId: member.id,
              dueDate: new Date(Date.now() + 3 * 86400000) },
    });
  }
  if (!task3) {
    task3 = await prisma.task.create({
      data: { title: "Setup hosting & domain", status: "TODO", priority: "MEDIUM",
              projectId: project.id, assigneeId: manager.id,
              dueDate: new Date(Date.now() + 7 * 86400000) },
    });
  }

  // ── Sample submission + review + KPI ──────────────────────────────────────
  const { toWeekYear, calculateKpi } = await import("../src/lib/rbac.js");
  const weekYear = toWeekYear();

  let sub = await prisma.workSubmission.findFirst({
    where: { taskId: task1.id, submittedBy: member.id, weekYear },
  });
  if (!sub) {
    sub = await prisma.workSubmission.create({
      data: {
        taskId: task1.id,
        submittedBy: member.id,
        content: "Wireframe homepage sudah selesai dan disetujui stakeholder.",
        weekYear,
      },
    });
  }

  const existingReview = await prisma.checklistReview.findUnique({
    where: { submissionId: sub.id },
  });
  if (!existingReview) {
    await prisma.checklistReview.create({
      data: {
        submissionId: sub.id,
        reviewerId: manager.id,
        qualityScore: 85,
        timelinessScore: 90,
        completenessScore: 80,
        collaborationScore: 75,
        initiativeScore: 70,
        notes: "Hasil bagus, wireframe bersih dan sesuai brief.",
        status: "APPROVED",
      },
    });
  }

  const breakdown = {
    quality: 85, timeliness: 90, completeness: 80,
    collaboration: 75, initiative: 70,
    tasksDone: 1, tasksLate: 0,
  };
  const { rawScore, bonus, finalScore } = calculateKpi(breakdown);

  await prisma.kpiScore.upsert({
    where: { userId_weekYear: { userId: member.id, weekYear } },
    create: { userId: member.id, weekYear, rawScore, bonus, finalScore, breakdown },
    update: { rawScore, bonus, finalScore, breakdown },
  });

  console.log(`Seed selesai.
Akun yang dibuat/diperbarui (menggunakan SEED_PASSWORD):
  admin@kreatif.id   → ADMIN
  manager@kreatif.id → MANAGER
  hrd@kreatif.id     → HRD
  member@kreatif.id  → MEMBER

KPI ${weekYear} untuk Member Sinta:
  raw=${rawScore}  bonus=${bonus}  final=${finalScore}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
