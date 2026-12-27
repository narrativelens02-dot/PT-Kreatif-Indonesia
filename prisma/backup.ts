/**
 * Backup seluruh data dari Neon ke file JSON.
 * Jalankan: npx tsx prisma/backup.ts
 */
import { PrismaClient } from "@prisma/client";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

const prisma = new PrismaClient();

async function main() {
  console.log("Menghubungi Neon database...");

  const [users, projects, projectMembers, tasks] = await Promise.all([
    prisma.user.findMany({ orderBy: { id: "asc" } }),
    prisma.project.findMany({ orderBy: { id: "asc" } }),
    prisma.projectMember.findMany({ orderBy: { id: "asc" } }),
    prisma.task.findMany({ orderBy: { id: "asc" } }),
  ]);

  const backup = {
    exportedAt: new Date().toISOString(),
    database: process.env.DATABASE_URL?.replace(/:\/\/[^@]+@/, "://***@"),
    counts: {
      users: users.length,
      projects: projects.length,
      projectMembers: projectMembers.length,
      tasks: tasks.length,
    },
    data: {
      users: users.map((u) => ({ ...u, passwordHash: "[REDACTED]" })),
      projects,
      projectMembers,
      tasks,
    },
  };

  mkdirSync(join(__dirname, "..", "backup"), { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = join(__dirname, "..", "backup", `neondb_backup_${stamp}.json`);
  writeFileSync(file, JSON.stringify(backup, null, 2), "utf-8");

  console.log(`\nBackup selesai:`);
  console.log(`  File   : ${file}`);
  console.log(`  Users  : ${users.length}`);
  console.log(`  Projects: ${projects.length}`);
  console.log(`  Members: ${projectMembers.length}`);
  console.log(`  Tasks  : ${tasks.length}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
