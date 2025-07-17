import { PrismaClient } from "@prisma/client";

const prismaClientSingleton = () => {
  return new PrismaClient();
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

export const db = prisma;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Health check utility for robust backend
export async function checkDbHealth() {
  try {
    await db.$connect();
    await db.user.count();
    await db.file.count();
    return true;
  } catch (error) {
    console.error('[DB Health] Error:', error);
    return false;
  }
}