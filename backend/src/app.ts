import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import websocket from "@fastify/websocket";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";
import { verifyCsrfOrigin } from "./middleware/auth.js";
import { registerAuthRoutes } from "./routes/auth.routes.js";

/** Build and configure the Fastify application instance with security plugins and routes. */
export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV !== "test",
    trustProxy: true,
  });

  await app.register(helmet);

  await app.register(cors, {
    origin: env.corsOrigins,
    credentials: true,
  });

  await app.register(cookie, {
    secret: env.COOKIE_SECRET,
  });

  await app.register(rateLimit, {
    global: false,
  });

  await app.register(websocket);

  app.addHook("onRequest", verifyCsrfOrigin);

  app.get("/health", async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: "ok", database: "connected" };
    } catch (error) {
      app.log.error(error, "Database health check failed");
      return reply.status(503).send({
        status: "error",
        database: "disconnected",
      });
    }
  });

  await registerAuthRoutes(app);

  return app;
}
