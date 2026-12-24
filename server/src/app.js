import express from "express";
import cors from "cors";
import helmet from "helmet";

import paymentRoutes from "./echo8v/routes/paymentRoutes.js";
import echo8vWebhookRoutes from "./echo8v/routes/echo8vWebhookRoutes.js";

const app = express();

// General HTTP middleware. Neither middleware consumes the request body.
app.use(helmet());
app.use(cors());

// IMPORTANT: Keep this before express.json().
// The Echo8V SDK needs the exact raw request bytes to verify the webhook HMAC.
app.use("/api/webhooks", echo8vWebhookRoutes);

// Parse JSON only after the raw-body webhook route has been registered.
app.use(express.json({ limit: "1mb" }));

// Frontend-facing payment endpoints:
// POST /api/v1/initialize
// GET  /api/v1/plans
app.use("/api/v1", paymentRoutes);

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

// Unknown routes.
app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested endpoint does not exist.",
    },
  });
});

// Centralized error handler. Do not expose stack traces or secrets.
app.use((err, _req, res, _next) => {
  console.error("Unhandled request error:", err?.message || err);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred.",
    },
  });
});

export default app;
