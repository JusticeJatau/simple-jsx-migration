import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";

import echo8vWebhookRoutes from "./echo8v/routes/echo8vWebhookRoutes.js";
import paymentRoutes from "./echo8v/routes/paymentRoutes.js";

const app = express();

app.use(helmet());
app.use(cors());

// IMPORTANT: The webhook router must run before express.json().
// Its express.raw() middleware needs the original request bytes for signature verification.
app.use("/api/webhooks", echo8vWebhookRoutes);

// Normal application JSON parsing comes after the raw-body webhook route.
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

// Frontend-facing payment initialization and plans endpoints.
app.use("/api/v1", paymentRoutes);

export default app;
