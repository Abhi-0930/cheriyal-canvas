import type { FastifyReply } from "fastify";
import { env } from "../config/env.js";
import { REFRESH_TOKEN_TTL_DAYS, type AuthActorType } from "./security.js";

export function getCookieNames(actorType: AuthActorType) {
  if (actorType === "ADMIN") {
    return {
      access: "cheriyal_admin_access",
      refresh: "cheriyal_admin_refresh",
      refreshPath: "/api/auth/admin",
    };
  }
  return {
    access: "cheriyal_user_access",
    refresh: "cheriyal_user_refresh",
    refreshPath: "/api/auth/user",
  };
}

/** Attach HttpOnly access and refresh cookies scoped to ADMIN or USER. */
export function setAuthCookies(
  reply: FastifyReply,
  actorType: AuthActorType,
  accessToken: string,
  refreshToken: string
): void {
  const names = getCookieNames(actorType);
  const isProd = env.NODE_ENV === "production";

  reply.setCookie(names.access, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });

  reply.setCookie(names.refresh, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: names.refreshPath,
    maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60,
  });
}

/** Clear HttpOnly access and refresh cookies for ADMIN or USER. */
export function clearAuthCookies(reply: FastifyReply, actorType: AuthActorType): void {
  const names = getCookieNames(actorType);
  const isProd = env.NODE_ENV === "production";

  reply.clearCookie(names.access, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
  });

  reply.clearCookie(names.refresh, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: names.refreshPath,
  });
}
