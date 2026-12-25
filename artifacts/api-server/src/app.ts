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

// CORS: only allow configured origins (plus common dev origins). The
// previous `origin: true` reflected any Origin header back to the client,
// which with credentials: true lets any site make authenticated requests.
const envOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const devOrigins =
  process.env.NODE_ENV === "production"
    ? []
    : ["http://localhost:24090", "http://localhost:5173", "http://localhost:3000"];
const allowedOrigins = [...envOrigins, ...devOrigins];

app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      // Same-origin / non-browser requests (no Origin header) are fine.
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // In development stay lenient so the Vite dev server just works;
      // in production only explicitly allowed origins pass.
      if (process.env.NODE_ENV !== "production") return callback(null, true);
      return callback(new Error(`Not allowed by CORS: ${origin}`));
    },
  }),
);

const MAX_BODY_SIZE = process.env.MAX_BODY_SIZE || "100kb";
app.use(express.json({ limit: MAX_BODY_SIZE }));
app.use(express.urlencoded({ extended: true, limit: MAX_BODY_SIZE }));

// Security headers applied to every response. CSP and HSTS are best set at
// the edge (Cloudflare) so they can't break Clerk's frontend-API flows here.
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

// Standard Clerk middleware — reads CLERK_PUBLISHABLE_KEY and
// CLERK_SECRET_KEY directly from environment variables. The previous
// host-based key lookup (publishableKeyFromHost) was built for Replit's
// multi-domain hosting and throws on a plain Vercel/Render deployment,
// which is what was causing the HTTP 500 on every authenticated request.
app.use(clerkMiddleware());

app.use("/api", router);

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
  const requestId = req.id ?? "unknown";
  // Log error (headers contain no secrets — logger redacts auth/cookie headers)
  logger.error(
    { err, url: req.originalUrl, method: req.method, requestId },
    "Unhandled error",
  );
  // Determine status code
  const status = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === "production";
  // Never leak stack traces or internal details to the client in production.
  const message =
    status >= 500 && isProduction
      ? "Internal server error"
      : err.message || "Internal Server Error";
  // Return error response
  res.status(status).json({ error: message, requestId });
});

export default app;