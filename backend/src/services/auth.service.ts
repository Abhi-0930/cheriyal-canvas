import crypto from "node:crypto";
import type { Prisma, PrismaClient } from "../lib/prisma.js";
import { AUDIT_ACTIONS, writeAuditLog } from "../lib/audit.js";
import { prisma } from "../lib/prisma.js";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  normalizeEmail,
  REFRESH_TOKEN_TTL_DAYS,
  signAccessToken,
  verifyPassword,
  type AuthActorType,
  type RequestContext,
} from "../lib/security.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface SafeAccount {
  id: string;
  email: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

interface InternalAccount extends SafeAccount {
  passwordHash: string;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
}

interface SessionRecord {
  id: string;
  actorId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

export class AuthServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

const ACCOUNT_SELECT = {
  id: true,
  email: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

const INTERNAL_ACCOUNT_SELECT = {
  ...ACCOUNT_SELECT,
  passwordHash: true,
  failedLoginAttempts: true,
  lockedUntil: true,
} as const;

function toSafeAccount(account: InternalAccount): SafeAccount {
  return {
    id: account.id,
    email: account.email,
    isActive: account.isActive,
    lastLoginAt: account.lastLoginAt,
    createdAt: account.createdAt,
  };
}

function getMetadataForActor(actorType: AuthActorType) {
  if (actorType === "ADMIN") {
    return {
      table: "admins",
      createdAction: AUDIT_ACTIONS.ADMIN_CREATED,
      loginSuccessAction: AUDIT_ACTIONS.ADMIN_LOGIN_SUCCESS,
      loginFailedAction: AUDIT_ACTIONS.ADMIN_LOGIN_FAILED,
      lockedAction: AUDIT_ACTIONS.ADMIN_LOCKED,
      logoutAction: AUDIT_ACTIONS.ADMIN_LOGOUT,
    };
  }
  return {
    table: "users",
    createdAction: AUDIT_ACTIONS.USER_CREATED,
    loginSuccessAction: AUDIT_ACTIONS.USER_LOGIN_SUCCESS,
    loginFailedAction: AUDIT_ACTIONS.USER_LOGIN_FAILED,
    lockedAction: AUDIT_ACTIONS.USER_LOCKED,
    logoutAction: AUDIT_ACTIONS.USER_LOGOUT,
  };
}

function createIdentityRepo(db: DbClient, actorType: AuthActorType) {
  if (actorType === "ADMIN") {
    return {
      findByEmail: (email: string): Promise<InternalAccount | null> =>
        db.admin.findUnique({ where: { email }, select: INTERNAL_ACCOUNT_SELECT }),
      findById: (id: string): Promise<InternalAccount | null> =>
        db.admin.findUnique({ where: { id }, select: INTERNAL_ACCOUNT_SELECT }),
      findSafeById: (id: string): Promise<SafeAccount | null> =>
        db.admin.findUnique({ where: { id }, select: ACCOUNT_SELECT }),
      createAccount: (data: { email: string; passwordHash: string; createdBy: string | null }) =>
        db.admin.create({ data, select: ACCOUNT_SELECT }),
      updateAccount: (id: string, data: Prisma.AdminUpdateInput) =>
        db.admin.update({ where: { id }, data, select: ACCOUNT_SELECT }),
      createSession: (data: {
        actorId: string;
        tokenHash: string;
        familyId: string;
        expiresAt: Date;
        context: RequestContext;
      }) =>
        db.adminSession.create({
          data: {
            adminId: data.actorId,
            tokenHash: data.tokenHash,
            familyId: data.familyId,
            expiresAt: data.expiresAt,
            ipAddress: data.context.ipAddress,
            userAgent: data.context.userAgent,
          },
        }),
      findSessionByTokenHash: async (tokenHash: string): Promise<SessionRecord | null> => {
        const row = await db.adminSession.findUnique({ where: { tokenHash } });
        if (!row) return null;
        return {
          id: row.id,
          actorId: row.adminId,
          familyId: row.familyId,
          expiresAt: row.expiresAt,
          revokedAt: row.revokedAt,
        };
      },
      revokeSession: (id: string) =>
        db.adminSession.update({ where: { id }, data: { revokedAt: new Date() } }),
      revokeFamily: (familyId: string) =>
        db.adminSession.updateMany({
          where: { familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        }),
      revokeAllForActor: (actorId: string) =>
        db.adminSession.updateMany({
          where: { adminId: actorId, revokedAt: null },
          data: { revokedAt: new Date() },
        }),
    };
  }

  return {
    findByEmail: (email: string): Promise<InternalAccount | null> =>
      db.user.findUnique({ where: { email }, select: INTERNAL_ACCOUNT_SELECT }),
    findById: (id: string): Promise<InternalAccount | null> =>
      db.user.findUnique({ where: { id }, select: INTERNAL_ACCOUNT_SELECT }),
    findSafeById: (id: string): Promise<SafeAccount | null> =>
      db.user.findUnique({ where: { id }, select: ACCOUNT_SELECT }),
    createAccount: (data: { email: string; passwordHash: string; createdBy: string | null }) =>
      db.user.create({ data, select: ACCOUNT_SELECT }),
    updateAccount: (id: string, data: Prisma.UserUpdateInput) =>
      db.user.update({ where: { id }, data, select: ACCOUNT_SELECT }),
    createSession: (data: {
      actorId: string;
      tokenHash: string;
      familyId: string;
      expiresAt: Date;
      context: RequestContext;
    }) =>
      db.userSession.create({
        data: {
          userId: data.actorId,
          tokenHash: data.tokenHash,
          familyId: data.familyId,
          expiresAt: data.expiresAt,
          ipAddress: data.context.ipAddress,
          userAgent: data.context.userAgent,
        },
      }),
    findSessionByTokenHash: async (tokenHash: string): Promise<SessionRecord | null> => {
      const row = await db.userSession.findUnique({ where: { tokenHash } });
      if (!row) return null;
      return {
        id: row.id,
        actorId: row.userId,
        familyId: row.familyId,
        expiresAt: row.expiresAt,
        revokedAt: row.revokedAt,
      };
    },
    revokeSession: (id: string) =>
      db.userSession.update({ where: { id }, data: { revokedAt: new Date() } }),
    revokeFamily: (familyId: string) =>
      db.userSession.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    revokeAllForActor: (actorId: string) =>
      db.userSession.updateMany({
        where: { userId: actorId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
  };
}

function getRefreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}

/** Create a new Admin or User account and record an audit log entry atomically. */
export async function createAccount(params: {
  actorType: AuthActorType;
  email: string;
  password: string;
  createdBy: string | null;
  auditActorType: "ADMIN" | "USER" | "SYSTEM";
  auditActorId: string | null;
  context: RequestContext;
}): Promise<SafeAccount> {
  const email = normalizeEmail(params.email);
  const meta = getMetadataForActor(params.actorType);
  const repo = createIdentityRepo(prisma, params.actorType);

  const existing = await repo.findByEmail(email);
  if (existing) {
    throw new AuthServiceError(409, "An account with this email already exists");
  }

  const passwordHash = await hashPassword(params.password);

  return prisma.$transaction(async (tx) => {
    const txRepo = createIdentityRepo(tx, params.actorType);
    const created = await txRepo.createAccount({
      email,
      passwordHash,
      createdBy: params.createdBy,
    });

    await writeAuditLog(tx, {
      actorType: params.auditActorType,
      actorId: params.auditActorId ?? created.id,
      action: meta.createdAction,
      targetTable: meta.table,
      targetId: created.id,
      context: params.context,
      metadata: { email: created.email },
    });

    return created;
  });
}

/** Authenticate an Admin or User, enforce lockout, issue tokens, and audit the outcome. */
export async function loginAccount(params: {
  actorType: AuthActorType;
  email: string;
  password: string;
  context: RequestContext;
}): Promise<{ account: SafeAccount; accessToken: string; refreshToken: string }> {
  const email = normalizeEmail(params.email);
  const meta = getMetadataForActor(params.actorType);
  const repo = createIdentityRepo(prisma, params.actorType);

  const account = await repo.findByEmail(email);
  if (!account) {
    await writeAuditLog(prisma, {
      actorType: params.actorType,
      actorId: null,
      action: meta.loginFailedAction,
      targetTable: meta.table,
      context: params.context,
      metadata: { email, reason: "ACCOUNT_NOT_FOUND" },
    });
    throw new AuthServiceError(401, "Invalid email or password");
  }

  if (!account.isActive) {
    await writeAuditLog(prisma, {
      actorType: params.actorType,
      actorId: account.id,
      action: meta.loginFailedAction,
      targetTable: meta.table,
      targetId: account.id,
      context: params.context,
      metadata: { email, reason: "ACCOUNT_INACTIVE" },
    });
    throw new AuthServiceError(403, "Account is disabled");
  }

  const now = new Date();
  if (account.lockedUntil && account.lockedUntil > now) {
    await writeAuditLog(prisma, {
      actorType: params.actorType,
      actorId: account.id,
      action: meta.loginFailedAction,
      targetTable: meta.table,
      targetId: account.id,
      context: params.context,
      metadata: { email, reason: "ACCOUNT_LOCKED", lockedUntil: account.lockedUntil.toISOString() },
    });
    throw new AuthServiceError(423, "Account temporarily locked due to repeated failed attempts");
  }

  const passwordValid = await verifyPassword(account.passwordHash, params.password);
  if (!passwordValid) {
    const nextAttempts = account.failedLoginAttempts + 1;
    const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
    const lockedUntil = shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null;

    await prisma.$transaction(async (tx) => {
      const txRepo = createIdentityRepo(tx, params.actorType);
      await txRepo.updateAccount(account.id, {
        failedLoginAttempts: shouldLock ? 0 : nextAttempts,
        lockedUntil,
      });

      await writeAuditLog(tx, {
        actorType: params.actorType,
        actorId: account.id,
        action: shouldLock ? meta.lockedAction : meta.loginFailedAction,
        targetTable: meta.table,
        targetId: account.id,
        context: params.context,
        metadata: {
          email,
          attempts: nextAttempts,
          reason: shouldLock ? "MAX_ATTEMPTS_LOCKOUT" : "INVALID_PASSWORD",
        },
      });
    });

    throw new AuthServiceError(
      shouldLock ? 423 : 401,
      shouldLock
        ? "Account temporarily locked due to repeated failed attempts"
        : "Invalid email or password"
    );
  }

  const rawRefreshToken = generateOpaqueToken();
  const tokenHash = hashToken(rawRefreshToken);
  const familyId = crypto.randomUUID();
  const accessToken = await signAccessToken(params.actorType, account.id, account.email);

  const safeAccount = await prisma.$transaction(async (tx) => {
    const txRepo = createIdentityRepo(tx, params.actorType);
    const updated = await txRepo.updateAccount(account.id, {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: now,
    });

    await txRepo.createSession({
      actorId: account.id,
      tokenHash,
      familyId,
      expiresAt: getRefreshExpiry(),
      context: params.context,
    });

    await writeAuditLog(tx, {
      actorType: params.actorType,
      actorId: account.id,
      action: meta.loginSuccessAction,
      targetTable: meta.table,
      targetId: account.id,
      context: params.context,
      metadata: { familyId },
    });

    return updated;
  });

  return { account: safeAccount, accessToken, refreshToken: rawRefreshToken };
}

/** Rotate a refresh token and detect token reuse across a session family. */
export async function refreshAccountSession(params: {
  actorType: AuthActorType;
  rawRefreshToken: string;
  context: RequestContext;
}): Promise<{ account: SafeAccount; accessToken: string; refreshToken: string }> {
  const meta = getMetadataForActor(params.actorType);
  const repo = createIdentityRepo(prisma, params.actorType);
  const tokenHash = hashToken(params.rawRefreshToken);

  const session = await repo.findSessionByTokenHash(tokenHash);
  if (!session) {
    throw new AuthServiceError(401, "Invalid refresh token");
  }

  if (session.revokedAt) {
    await prisma.$transaction(async (tx) => {
      const txRepo = createIdentityRepo(tx, params.actorType);
      await txRepo.revokeFamily(session.familyId);
      await writeAuditLog(tx, {
        actorType: params.actorType,
        actorId: session.actorId,
        action: AUDIT_ACTIONS.TOKEN_REUSE_DETECTED,
        targetTable: meta.table,
        targetId: session.actorId,
        context: params.context,
        metadata: { familyId: session.familyId },
      });
    });
    throw new AuthServiceError(401, "Session compromised; please log in again");
  }

  if (session.expiresAt <= new Date()) {
    await repo.revokeSession(session.id);
    throw new AuthServiceError(401, "Refresh token expired");
  }

  const account = await repo.findById(session.actorId);
  if (!account || !account.isActive) {
    await repo.revokeFamily(session.familyId);
    throw new AuthServiceError(401, "Account unavailable");
  }

  const nextRefreshToken = generateOpaqueToken();
  const nextTokenHash = hashToken(nextRefreshToken);
  const accessToken = await signAccessToken(params.actorType, account.id, account.email);

  await prisma.$transaction(async (tx) => {
    const txRepo = createIdentityRepo(tx, params.actorType);
    await txRepo.revokeSession(session.id);
    await txRepo.createSession({
      actorId: account.id,
      tokenHash: nextTokenHash,
      familyId: session.familyId,
      expiresAt: getRefreshExpiry(),
      context: params.context,
    });
    await writeAuditLog(tx, {
      actorType: params.actorType,
      actorId: account.id,
      action: AUDIT_ACTIONS.TOKEN_REFRESHED,
      targetTable: meta.table,
      targetId: account.id,
      context: params.context,
      metadata: { familyId: session.familyId },
    });
  });

  return {
    account: toSafeAccount(account),
    accessToken,
    refreshToken: nextRefreshToken,
  };
}

/** Revoke the current refresh session (if present) and write a logout audit entry. */
export async function logoutAccount(params: {
  actorType: AuthActorType;
  rawRefreshToken?: string;
  context: RequestContext;
}): Promise<void> {
  const meta = getMetadataForActor(params.actorType);
  const repo = createIdentityRepo(prisma, params.actorType);

  if (!params.rawRefreshToken) {
    return;
  }

  const session = await repo.findSessionByTokenHash(hashToken(params.rawRefreshToken));
  if (!session) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    const txRepo = createIdentityRepo(tx, params.actorType);
    if (!session.revokedAt) {
      await txRepo.revokeSession(session.id);
    }
    await writeAuditLog(tx, {
      actorType: params.actorType,
      actorId: session.actorId,
      action: meta.logoutAction,
      targetTable: meta.table,
      targetId: session.actorId,
      context: params.context,
    });
  });
}

/** Fetch safe profile fields for an authenticated Admin or User. */
export async function getAccountProfile(
  actorType: AuthActorType,
  actorId: string
): Promise<SafeAccount | null> {
  const repo = createIdentityRepo(prisma, actorType);
  return repo.findSafeById(actorId);
}

/** Change password, revoke all active sessions for the account, and log the change. */
export async function changePassword(params: {
  actorType: AuthActorType;
  actorId: string;
  currentPassword: string;
  newPassword: string;
  context: RequestContext;
}): Promise<void> {
  const meta = getMetadataForActor(params.actorType);
  const repo = createIdentityRepo(prisma, params.actorType);

  const account = await repo.findById(params.actorId);
  if (!account || !account.isActive) {
    throw new AuthServiceError(404, "Account not found");
  }

  const valid = await verifyPassword(account.passwordHash, params.currentPassword);
  if (!valid) {
    throw new AuthServiceError(401, "Current password is incorrect");
  }

  const newHash = await hashPassword(params.newPassword);

  await prisma.$transaction(async (tx) => {
    const txRepo = createIdentityRepo(tx, params.actorType);
    await txRepo.updateAccount(account.id, {
      passwordHash: newHash,
      updatedBy: account.id,
    });
    await txRepo.revokeAllForActor(account.id);
    await writeAuditLog(tx, {
      actorType: params.actorType,
      actorId: account.id,
      action: AUDIT_ACTIONS.PASSWORD_CHANGED,
      targetTable: meta.table,
      targetId: account.id,
      context: params.context,
    });
  });
}
