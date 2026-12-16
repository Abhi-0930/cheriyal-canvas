import crypto from "node:crypto";
import argon2 from "argon2";
import { SignJWT, jwtVerify } from "jose";
import type { FastifyRequest } from "fastify";
import { env } from "../config/env.js";

export type AuthActorType = "ADMIN" | "USER";

export interface AccessTokenPayload {
  sub: string;
  email: string;
  actorType: AuthActorType;
}

export interface RequestContext {
  ipAddress: string | null;
  userAgent: string | null;
}

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_DAYS = 7;

const encoder = new TextEncoder();

function getJwtConfig(actorType: AuthActorType) {
  if (actorType === "ADMIN") {
    return {
      secret: encoder.encode(env.ADMIN_JWT_SECRET),
      audience: "cheriyal-admin",
      issuer: "cheriyal-canvas-api",
    };
  }
  return {
    secret: encoder.encode(env.USER_JWT_SECRET),
    audience: "cheriyal-user",
    issuer: "cheriyal-canvas-api",
  };
}

function applyPepper(password: string): string {
  return crypto
    .createHmac("sha256", env.PASSWORD_PEPPER)
    .update(password)
    .digest("hex");
}

/** Normalize an email address for consistent lookup and uniqueness. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Hash a plaintext password with a server-side pepper and Argon2id. */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(applyPepper(password), {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

/** Verify a plaintext password against a stored Argon2id hash. */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, applyPepper(password));
  } catch {
    return false;
  }
}

/** Generate a cryptographically random opaque token for refresh sessions. */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString("base64url");
}

/** Hash an opaque token using SHA-256 before storing it in PostgreSQL. */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/** Sign a short-lived JWT access token scoped strictly to ADMIN or USER. */
export async function signAccessToken(
  actorType: AuthActorType,
  subjectId: string,
  email: string
): Promise<string> {
  const { secret, audience, issuer } = getJwtConfig(actorType);
  return new SignJWT({ email, actorType })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subjectId)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret);
}

/** Verify a JWT access token using the actor-specific secret and audience. */
export async function verifyAccessToken(
  expectedActorType: AuthActorType,
  token: string
): Promise<AccessTokenPayload> {
  const { secret, audience, issuer } = getJwtConfig(expectedActorType);
  const { payload } = await jwtVerify(token, secret, {
    issuer,
    audience,
  });

  if (
    typeof payload.sub !== "string" ||
    typeof payload.email !== "string" ||
    payload.actorType !== expectedActorType
  ) {
    throw new Error("Invalid token claims");
  }

  return {
    sub: payload.sub,
    email: payload.email,
    actorType: expectedActorType,
  };
}

/** Extract client IP and user-agent metadata for session and audit logging. */
export function getRequestContext(request: FastifyRequest): RequestContext {
  const userAgentHeader = request.headers["user-agent"];
  return {
    ipAddress: request.ip ?? null,
    userAgent: typeof userAgentHeader === "string" ? userAgentHeader.slice(0, 512) : null,
  };
}
