import { PrismaClient } from "@prisma/client";
import { withAccelerate } from "@prisma/extension-accelerate";

function createPrismaClient() {
  const accelerateUrl = process.env.DATABASE_PRISMA_DATABASE_URL;
  const runtimeDatabaseUrl =
    (accelerateUrl?.startsWith("prisma") ? accelerateUrl : null) ||
    process.env.DATABASE_POSTGRES_URL ||
    process.env.DATABASE_URL;
  console.info("Runtime database protocol:", runtimeDatabaseUrl?.split(":")[0] || "missing");
  const client = new PrismaClient(
    runtimeDatabaseUrl
      ? { datasources: { db: { url: runtimeDatabaseUrl } } }
      : undefined
  );
  return accelerateUrl?.startsWith("prisma")
    ? client.$extends(withAccelerate()) as unknown as PrismaClient
    : client;
}

type PrismaClientInstance = ReturnType<typeof createPrismaClient>;
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClientInstance };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
