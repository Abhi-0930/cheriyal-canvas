import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../config/env.js";
import { getCookieNames } from "../lib/cookies.js";
import { prisma } from "../lib/prisma.js";
import { verifyAccessToken, type AuthActorType } from "../lib/security.js";

export interface AuthenticatedActor {
  actorType: AuthActorType;
  id: string;
  email: string;
}

declare module "fastify" {
  interface FastifyRequest {
    auth?: AuthenticatedActor;
  }
}

function extractAccessToken(request: FastifyRequest, actorType: AuthActorType): string | null {
  const cookieName = getCookieNames(actorType).access;
  const cookieToken = request.cookies[cookieName];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = request.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length).trim();
  }

  return null;
}

async function isActiveAccount(actorType: AuthActorType, id: string): Promise<boolean> {
  if (actorType === "ADMIN") {
    const admin = await prisma.admin.findUnique({
      where: { id },
      select: { isActive: true },
    });
    return Boolean(admin?.isActive);
  }
  const user = await prisma.user.findUnique({
    where: { id },
    select: { isActive: true },
  });
  return Boolean(user?.isActive);
}

/** Authenticate a Fastify request or WebSocket upgrade for ADMIN or USER. */
export async function authenticateActor(
  request: FastifyRequest,
  actorType: AuthActorType
): Promise<AuthenticatedActor | null> {
  const token = extractAccessToken(request, actorType);
  if (!token) {
    return null;
  }

  try {
    const payload = await verifyAccessToken(actorType, token);
    const active = await isActiveAccount(actorType, payload.sub);
    if (!active) {
      return null;
    }
    return {
      actorType,
      id: payload.sub,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

function createAuthGuard(actorType: AuthActorType) {
  return async function authGuard(request: FastifyRequest, reply: FastifyReply) {
    const actor = await authenticateActor(request, actorType);
    if (!actor) {
      return reply.status(401).send({ error: "Unauthorized" });
    }
    request.auth = actor;
  };
}

export const requireAdmin = createAuthGuard("ADMIN");
export const requireUser = createAuthGuard("USER");

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Enforce Origin/Referer allowlist on state-changing requests to mitigate CSRF. */
export async function verifyCsrfOrigin(request: FastifyRequest, reply: FastifyReply) {
  if (SAFE_HTTP_METHODS.has(request.method)) {
    return;
  }

  const origin = request.headers.origin;
  if (origin) {
    if (!env.corsOrigins.includes(origin)) {
      return reply.status(403).send({ error: "Forbidden origin" });
    }
    return;
  }

  const referer = request.headers.referer;
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (!env.corsOrigins.includes(refererOrigin)) {
        return reply.status(403).send({ error: "Forbidden referer" });
      }
    } catch {
      return reply.status(403).send({ error: "Invalid referer" });
    }
  }
}
