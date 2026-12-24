/**
 * Echo8V Inbound Webhook Route (Express Router)
 *
 * Purpose:
 *   Declares the signed webhook receiver endpoint:
 *   - `POST /api/webhooks/echo8v` (mount this router at `/api/webhooks`)
 *
 * IMPORTANT — Who calls this endpoint:
 *   This route receives signed notifications from **Echo8V Payment Hub**,
 *   NOT directly from Paystack. (Paystack sends its webhooks to the Payment
 *   Hub's own `/api/v1/webhooks/paystack` endpoint.)
 *
 * CRITICAL — Raw body middleware ordering:
 *   Mount this router **BEFORE** global `app.use(express.json())` so
 *   `express.raw({ type: "application/json" })` captures the exact unmodified
 *   request bytes required for HMAC-SHA256 signature verification.
 *
 * Mounting instructions:
 *   ```js
 *   import echo8vWebhookRoutes from "./echo8v/routes/echo8vWebhookRoutes.js";
 *   // 1. Mount BEFORE express.json() and user auth middleware:
 *   app.use("/api/webhooks", echo8vWebhookRoutes);
 *   // 2. Then register express.json() and your normal app routes:
 *   app.use(express.json());
 *   ```
 *
 * Authentication & Security:
 *   - Do NOT put user session/JWT auth middleware on this route.
 *   - Requests are authenticated by `createExpressWebhook()` using HMAC-SHA256
 *     over `${X-Echo8V-Timestamp}.${rawBody}` and `X-Echo8V-App-ID`.
 *   - Expected HTTP status codes:
 *     200 (processed / duplicate already processed)
 *     202 (quarantined mismatch or ignored unknown event)
 *     400 (malformed JSON, missing/invalid payload fields, unknown event)
 *     401 (missing/invalid signature or expired timestamp)
 *     403 (applicationId mismatch)
 *     409 (event currently in progress or conflicting eventId payload)
 *     422 (permanently failed or rejected mismatch)
 *     500/503 (raw body missing, handler failure, or storage error)
 *
 * Communicates with:
 *   - Calls `getEcho8VWebhookHandler()` in `services/echo8vNotificationService.js`.
 */

import express from "express";
import { getEcho8VWebhookHandler } from "../services/echo8vNotificationService.js";

const router = express.Router();

/**
 * POST /api/webhooks/echo8v
 * Uses `express.raw({ type: "application/json" })` to preserve exact raw bytes.
 */
router.post(
  "/echo8v",
  express.raw({ type: "application/json" }),
  async (req, res, next) => {
    try {
      const webhookHandler = await getEcho8VWebhookHandler();
      return webhookHandler(req, res, next);
    } catch (err) {
      // Never expose webhook secrets or internal connection strings in HTTP responses.
      return res.status(500).json({
        error: {
          code: "ECHO8V_WEBHOOK_INIT_ERROR",
          message:
            err?.code === "ECHO8V_CONFIGURATION_ERROR"
              ? "Echo8V webhook handler is not properly configured."
              : "Echo8V webhook handler failed to initialize.",
        },
      });
    }
  },
);

export default router;
