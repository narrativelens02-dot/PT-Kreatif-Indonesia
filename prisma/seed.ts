// Seed data awal: satu admin, satu manager, satu member, plus contoh proyek/tugas.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@kreatif.id" },
    update: {},
    create: { name: "Admin Kreatif", email: "admin@kreatif.id", passwordHash, role: "ADMIN" },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@kreatif.id" },
    update: {},
    create: { name: "Manager Budi", email: "manager@kreatif.id", passwordHash, role: "MANAGER" },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@kreatif.id" },
    update: {},
    create: { name: "Member Sinta", email: "member@kreatif.id", passwordHash, role: "MEMBER" },
  });

  const existingProject = await prisma.project.findFirst({ where: { name: "Website Company Profile" } });
  if (!existingProject) {
    const project = await prisma.project.create({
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

    await prisma.task.createMany({
      data: [
        {
          title: "Desain wireframe homepage",
          status: "DONE",
          priority: "HIGH",
          projectId: project.id,
          assigneeId: member.id,
        },
        {
          title: "Implementasi halaman utama",
          status: "IN_PROGRESS",
          priority: "HIGH",
          projectId: project.id,
          assigneeId: member.id,
        },
        {
          title: "Setup hosting & domain",
          status: "TODO",
          priority: "MEDIUM",
          projectId: project.id,
          assigneeId: manager.id,
        },
      ],
    });
  }

  console.log("Seed selesai. Login: admin@kreatif.id / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
