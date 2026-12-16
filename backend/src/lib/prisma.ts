import { PrismaClient, Prisma, ActorType } from "../../node_modules/.cheriyal-prisma/index.js";

export { PrismaClient, Prisma, ActorType };

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
