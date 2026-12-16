import "dotenv/config";
import { env } from "../src/config/env.js";
import { AUDIT_ACTIONS, writeAuditLog } from "../src/lib/audit.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword, normalizeEmail } from "../src/lib/security.js";

async function main() {
  const email = normalizeEmail(env.SEED_ADMIN_EMAIL ?? "admin@cheriyalcanvas.com");
  const password = env.SEED_ADMIN_PASSWORD;

  if (!password) {
    throw new Error("SEED_ADMIN_PASSWORD must be set in .env before running the seed script.");
  }

  const existing = await prisma.admin.findUnique({
    where: { email },
    select: { id: true, email: true },
  });

  if (existing) {
    console.log(`Initial admin already exists: ${existing.email} (${existing.id})`);
    return;
  }

  const passwordHash = await hashPassword(password);

  const admin = await prisma.$transaction(async (tx) => {
    const created = await tx.admin.create({
      data: {
        email,
        passwordHash,
        createdBy: "SYSTEM_SEED",
      },
      select: { id: true, email: true, createdAt: true },
    });

    await writeAuditLog(tx, {
      actorType: "SYSTEM",
      actorId: "SEED_SCRIPT",
      action: AUDIT_ACTIONS.ADMIN_CREATED,
      targetTable: "admins",
      targetId: created.id,
      metadata: { email: created.email, source: "prisma/seed.ts" },
    });

    return created;
  });

  console.log(`Seeded initial admin: ${admin.email} (${admin.id})`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
