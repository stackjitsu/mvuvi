import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set before starting the Mvuvi server.");
}

const globalForPrisma = globalThis as typeof globalThis & {
  mvuviPrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.mvuviPrisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      connectionTimeoutMillis: 5_000,
      max: 10,
    }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.mvuviPrisma = prisma;
}
