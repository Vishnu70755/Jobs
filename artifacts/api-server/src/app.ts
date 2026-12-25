import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { config as dotenvConfig } from "dotenv";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import router from "./routes";
import { logger } from "./lib/logger";

// Load the consolidated repo root .env (server-side only) before the app
// initializes, so MAIN_ADMIN_CLERK_ID (and any other server secrets) are
// available to middleware and route handlers. This file is never read by the frontend.
dotenvConfig({
  path: join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", ".env"),
});

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Standard Clerk middleware — reads CLERK_PUBLISHABLE_KEY and
// CLERK_SECRET_KEY directly from environment variables. The previous
// host-based key lookup (publishableKeyFromHost) was built for Replit's
// multi-domain hosting and throws on a plain Vercel/Render deployment,
// which is what was causing the HTTP 500 on every authenticated request.
app.use(clerkMiddleware());

app.use("/api", router);

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
  // Log error
  logger.error({ err, url: req.originalUrl, method: req.method, headers: req.headers }, "Unhandled error");
  // Determine status code
  const status = err.status || err.statusCode || 500;
  // Return error response
  res.status(status).json({ error: err.message || "Internal Server Error" });
});

export default app;