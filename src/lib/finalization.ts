import { prisma } from "@/lib/prisma";

/** true bila minggu tersebut sudah difinalisasi (nilai terkunci) */
export async function isWeekFinalized(weekYear: string): Promise<boolean> {
  const found = await prisma.weeklyFinalization.findUnique({ where: { weekYear } });
  return found !== null;
}
