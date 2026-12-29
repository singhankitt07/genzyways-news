import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const runtimeDatabaseUrl =
  process.env.DATABASE_POSTGRES_URL ||
  process.env.DATABASE_PRISMA_DATABASE_URL ||
  process.env.DATABASE_URL;

const prismaClient = new PrismaClient(
  runtimeDatabaseUrl
    ? { datasources: { db: { url: runtimeDatabaseUrl } } }
    : undefined
);

export const prisma = globalForPrisma.prisma ?? prismaClient;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
