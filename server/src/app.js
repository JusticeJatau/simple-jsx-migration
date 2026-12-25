import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import checkoutRoutes from "./routes/checkout.routes.js";
import echo8vWebhookRoutes from "./routes/echo8vWebhook.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Requests without Origin include health checks and server-to-server calls.
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by Tradish API CORS policy."));
    },
    credentials: true,
  }),
);
app.use(
  express.json({
    verify: (req, res, buf) => {
      // Store the raw body for signature verification in the Echo8V webhook route.
      req.rawBody = Buffer.from(buf);
    }
  })
);

app.use("/api/webhook", echo8vWebhookRoutes);
// The Echo8V webhook route will be mounted with express.raw() BEFORE this
// JSON parser in Phase 4 so signature verification receives the original bytes.
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "tradish-api",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});
app.use("/api/v1", checkoutRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
    path: req.originalUrl,
  });
});

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  if (status >= 500) {
    console.error("[Tradish API]", error);
  }
  res.status(status).json({
    success: false,
    message: status >= 500 ? "An unexpected server error occurred." : error.message,
  });
});

export default app;
