import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { clearAuthCookies, getCookieNames, setAuthCookies } from "../lib/cookies.js";
import { prisma } from "../lib/prisma.js";
import { getRequestContext, type AuthActorType } from "../lib/security.js";
import { requireAdmin, requireUser } from "../middleware/auth.js";
import {
  AuthServiceError,
  changePassword,
  createAccount,
  getAccountProfile,
  loginAccount,
  logoutAccount,
  refreshAccountSession,
} from "../services/auth.service.js";

const loginBodySchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

const adminCreateSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
});

const userRegisterSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
});

const changePasswordSchema = (minLength: number) =>
  z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(minLength).max(128),
  });

const auditQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

function handleAuthError(reply: FastifyReply, error: unknown) {
  if (error instanceof AuthServiceError) {
    return reply.status(error.statusCode).send({ error: error.message });
  }
  if (error instanceof z.ZodError) {
    return reply.status(400).send({
      error: "Validation failed",
      details: error.flatten().fieldErrors,
    });
  }
  throw error;
}

function registerSharedActorRoutes(
  app: FastifyInstance,
  actorType: AuthActorType,
  prefix: string,
  guard: typeof requireAdmin | typeof requireUser,
  minPasswordLength: number
) {
  const cookieNames = getCookieNames(actorType);

  app.post(
    `${prefix}/login`,
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "15 minutes",
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = loginBodySchema.parse(request.body);
        const result = await loginAccount({
          actorType,
          email: body.email,
          password: body.password,
          context: getRequestContext(request),
        });
        setAuthCookies(reply, actorType, result.accessToken, result.refreshToken);
        return reply.send({ account: result.account });
      } catch (error) {
        return handleAuthError(reply, error);
      }
    }
  );

  app.post(
    `${prefix}/refresh`,
    {
      config: {
        rateLimit: {
          max: 30,
          timeWindow: "15 minutes",
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const rawRefreshToken = request.cookies[cookieNames.refresh];
      if (!rawRefreshToken) {
        return reply.status(401).send({ error: "Missing refresh token" });
      }

      try {
        const result = await refreshAccountSession({
          actorType,
          rawRefreshToken,
          context: getRequestContext(request),
        });
        setAuthCookies(reply, actorType, result.accessToken, result.refreshToken);
        return reply.send({ account: result.account });
      } catch (error) {
        clearAuthCookies(reply, actorType);
        return handleAuthError(reply, error);
      }
    }
  );

  app.post(`${prefix}/logout`, async (request: FastifyRequest, reply: FastifyReply) => {
    const rawRefreshToken = request.cookies[cookieNames.refresh];
    await logoutAccount({
      actorType,
      rawRefreshToken,
      context: getRequestContext(request),
    });
    clearAuthCookies(reply, actorType);
    return reply.send({ message: "Logged out" });
  });

  app.get(
    `${prefix}/me`,
    { preHandler: [guard] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const account = await getAccountProfile(actorType, request.auth!.id);
      if (!account) {
        return reply.status(404).send({ error: "Account not found" });
      }
      return reply.send({ account });
    }
  );

  app.post(
    `${prefix}/change-password`,
    {
      preHandler: [guard],
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "15 minutes",
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = changePasswordSchema(minPasswordLength).parse(request.body);
        await changePassword({
          actorType,
          actorId: request.auth!.id,
          currentPassword: body.currentPassword,
          newPassword: body.newPassword,
          context: getRequestContext(request),
        });
        clearAuthCookies(reply, actorType);
        return reply.send({ message: "Password updated. Please log in again." });
      } catch (error) {
        return handleAuthError(reply, error);
      }
    }
  );
}

/** Register separated Admin and User authentication routes with auditing. */
export async function registerAuthRoutes(app: FastifyInstance) {
  registerSharedActorRoutes(app, "ADMIN", "/api/auth/admin", requireAdmin, 12);
  registerSharedActorRoutes(app, "USER", "/api/auth/user", requireUser, 8);

  // Only an existing authenticated Admin can create another Admin account.
  app.post(
    "/api/auth/admin/admins",
    {
      preHandler: [requireAdmin],
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "15 minutes",
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = adminCreateSchema.parse(request.body);
        const created = await createAccount({
          actorType: "ADMIN",
          email: body.email,
          password: body.password,
          createdBy: request.auth!.id,
          auditActorType: "ADMIN",
          auditActorId: request.auth!.id,
          context: getRequestContext(request),
        });
        return reply.status(201).send({ account: created });
      } catch (error) {
        return handleAuthError(reply, error);
      }
    }
  );

  // Public registration is only for storefront buyers (users table).
  app.post(
    "/api/auth/user/register",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "15 minutes",
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = userRegisterSchema.parse(request.body);
        const created = await createAccount({
          actorType: "USER",
          email: body.email,
          password: body.password,
          createdBy: "SELF",
          auditActorType: "USER",
          auditActorId: null,
          context: getRequestContext(request),
        });
        return reply.status(201).send({ account: created });
      } catch (error) {
        return handleAuthError(reply, error);
      }
    }
  );

  // Admin-only endpoint to inspect the audit log trail.
  app.get(
    "/api/auth/admin/audit-logs",
    { preHandler: [requireAdmin] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const query = auditQuerySchema.parse(request.query);
        const [logs, total] = await Promise.all([
          prisma.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: query.limit,
            skip: query.offset,
          }),
          prisma.auditLog.count(),
        ]);
        return reply.send({ logs, total });
      } catch (error) {
        return handleAuthError(reply, error);
      }
    }
  );
}
