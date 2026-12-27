import { PrismaClient } from "@prisma/client";

// Satu instance PrismaClient global (hindari banyak koneksi saat dev/HMR).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}

// Lazy proxy agar `new PrismaClient()` tidak dieksekusi saat Next.js
// mengevaluasi modul API route ketika build (`Collecting page data`).
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
