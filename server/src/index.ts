import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import { apiRouter } from "./routes";
import { errorHandler } from "./middleware/errorHandler";
import { releaseExpiredOrders } from "./services/orderService";
import { getFirebaseAdmin } from "./lib/firebaseAdmin";
import { missingProductionSettings } from "./lib/startupCheck";

dotenv.config();

// Attempt Firebase Admin initialization early
getFirebaseAdmin();

const missing = missingProductionSettings(process.env);
if (missing.length > 0) {
  console.error(`[Server] Not started. Missing settings: ${missing.join(", ")}`);
  process.exit(1);
}

const app = express();
// Behind a host's proxy, the visitor's address comes from X-Forwarded-For. Trust only
// the known number of proxies, or visitors could fake an address to dodge rate limits.
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS) || 0);
const port = process.env.PORT || 8080;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

// 1. Security Headers via Helmet
app.use(helmet());

// 2. Strict CORS allowlist
const allowedOrigins =
  process.env.NODE_ENV === "production"
    ? [clientOrigin]
    : [clientOrigin, "http://localhost:5173", "http://127.0.0.1:5173"];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, webhooks)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);

// 3. Global Rate Limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per 15 minutes
  // Webhooks are signature-checked, and dropping one could delay a paid order.
  skip: (req) => req.path.startsWith("/api/v1/webhooks/"),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests. Please try again later.",
    },
  },
});
app.use(globalLimiter);

// 4. Body Parsers (with raw body buffer preserved for webhook signature checks)
app.use(
  express.json({
    limit: "1mb",
    verify: (req: Request, _res: Response, buf: Buffer) => {
      // Preserve raw body on request object for Razorpay webhook verification
      (req as unknown as { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// 5. Mount API Routes at /api/v1
app.use("/api/v1", apiRouter);

// 6. 404 Not Found Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested API endpoint does not exist.",
    },
  });
});

// 7. Global Centralized Error Handler
app.use(errorHandler);

// Start server
if (process.env.NODE_ENV !== "test") {
  // Return stock held by unpaid orders even when nobody is checking out.
  setInterval(() => {
    releaseExpiredOrders().catch((err) => console.error("[Orders] Expiry check failed:", err));
  }, 5 * 60 * 1000).unref();

  app.listen(port, () => {
    console.log(`[Server] Art Store API running on port ${port} (mode: ${process.env.NODE_ENV || "development"})`);
  });
}

export default app;
