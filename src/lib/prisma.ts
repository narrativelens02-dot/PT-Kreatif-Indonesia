import { PrismaClient } from "@prisma/client";

// Satu instance PrismaClient global (hindari banyak koneksi saat dev/HMR).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
