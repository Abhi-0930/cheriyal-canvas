import type { ActorType, Prisma, PrismaClient } from "./prisma.js";
import type { RequestContext } from "./security.js";

export const AUDIT_ACTIONS = {
  ADMIN_CREATED: "ADMIN_CREATED",
  ADMIN_UPDATED: "ADMIN_UPDATED",
  ADMIN_LOGIN_SUCCESS: "ADMIN_LOGIN_SUCCESS",
  ADMIN_LOGIN_FAILED: "ADMIN_LOGIN_FAILED",
  ADMIN_LOCKED: "ADMIN_LOCKED",
  ADMIN_LOGOUT: "ADMIN_LOGOUT",
  USER_CREATED: "USER_CREATED",
  USER_UPDATED: "USER_UPDATED",
  USER_LOGIN_SUCCESS: "USER_LOGIN_SUCCESS",
  USER_LOGIN_FAILED: "USER_LOGIN_FAILED",
  USER_LOCKED: "USER_LOCKED",
  USER_LOGOUT: "USER_LOGOUT",
  TOKEN_REFRESHED: "TOKEN_REFRESHED",
  TOKEN_REUSE_DETECTED: "TOKEN_REUSE_DETECTED",
  PASSWORD_CHANGED: "PASSWORD_CHANGED",
} as const;

type DbClient = PrismaClient | Prisma.TransactionClient;

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordHash",
  "currentPassword",
  "newPassword",
  "token",
  "refreshToken",
  "accessToken",
  "secret",
]);

function sanitizeMetadata(
  metadata?: Record<string, unknown>
): Prisma.InputJsonValue | undefined {
  if (!metadata) {
    return undefined;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (!SENSITIVE_KEYS.has(key)) {
      clean[key] = value;
    }
  }
  return clean as Prisma.InputJsonValue;
}

export interface AuditLogInput {
  actorType: ActorType;
  actorId?: string | null;
  action: string;
  targetTable: string;
  targetId?: string | null;
  context?: RequestContext;
  metadata?: Record<string, unknown>;
}

/** Write an immutable audit log record (safe to invoke inside a Prisma transaction). */
export async function writeAuditLog(db: DbClient, input: AuditLogInput): Promise<void> {
  await db.auditLog.create({
    data: {
      actorType: input.actorType,
      actorId: input.actorId ?? null,
      action: input.action,
      targetTable: input.targetTable,
      targetId: input.targetId ?? null,
      ipAddress: input.context?.ipAddress ?? null,
      userAgent: input.context?.userAgent ?? null,
      metadata: sanitizeMetadata(input.metadata),
    },
  });
}
