/**
 * Echo8V Inbound Notification Service (Express Webhook Handler Factory)
 *
 * Purpose:
 *   Connects configuration, durable storage, and your lifecycle callbacks to
 *   the package's existing `createExpressWebhook()` adapter.
 *
 * Role in Echo8V integration:
 *   Inbound verification and processing layer. Reuses `createExpressWebhook()`
 *   from `"@echo8v/notifications/express"` — does NOT reimplement HMAC
 *   verification, timestamp skew checks, or idempotency locking.
 *
 * Communicates with:
 *   - Reads config from `config/echo8v.js`.
 *   - Connects durable storage via `storage/echo8vStorage.js`.
 *   - Uses `validateTransaction`, `onPaymentSuccessful`, `onPaymentFailed`,
 *     `onPaymentRefunded`, and `onTransactionMismatch` from
 *     `controllers/notificationController.js`.
 *   - Invoked by `routes/echo8vWebhookRoutes.js`.
 *
 * Customization required:
 *   - None directly required here once env vars, storage, and callbacks are set.
 *   - OPTIONAL: Pass a custom structured `logger` or `metrics` object from
 *     `createEcho8VMetrics()` / `createStructuredLogger()`.
 *   - OPTIONAL: If you need background recovery of failed/stale events, create
 *     and explicitly start/stop `createRecoveryWorker()` in your server lifecycle.
 *     (This service deliberately does NOT auto-start background timers on import.)
 */

import { createExpressWebhook } from "@echo8v/notifications/express";
import { echo8vConfig } from "../config/echo8v.js";
import { getEcho8VStorage } from "../storage/echo8vStorage.js";
import {
  onPaymentFailed,
  onPaymentRefunded,
  onPaymentSuccessful,
  onTransactionMismatch,
  validateTransaction,
} from "../controllers/notificationController.js";

/** @type {Promise<import("express").RequestHandler> | null} */
let webhookHandlerPromise = null;

/**
 * Lazily constructs and caches the Express webhook handler backed by the
 * configured durable storage adapter.
 *
 * @returns {Promise<import("express").RequestHandler>}
 */
export function getEcho8VWebhookHandler() {
  if (!webhookHandlerPromise) {
    webhookHandlerPromise = (async () => {
      const storage = await getEcho8VStorage();

      return createExpressWebhook({
        applicationId: echo8vConfig.applicationId || process.env.ECHO8V_APP_ID,
        secret: echo8vConfig.webhookSecret || process.env.ECHO8V_WEBHOOK_SECRET,
        previousSecret:
          echo8vConfig.previousWebhookSecret || process.env.ECHO8V_PREVIOUS_WEBHOOK_SECRET || "",
        storage,
        timestampToleranceSeconds: echo8vConfig.timestampToleranceSeconds,
        leaseDurationMs: echo8vConfig.leaseDurationMs,
        mismatchBehavior: echo8vConfig.mismatchBehavior,
        unknownEventBehavior: echo8vConfig.unknownEventBehavior,
        validateTransaction,
        onMismatch: onTransactionMismatch,
        onPaymentSuccessful,
        onPaymentFailed,
        onPaymentRefunded,
      });
    })().catch((err) => {
      // Clear cached promise so subsequent requests can retry after fixing config/DB.
      webhookHandlerPromise = null;
      throw err;
    });
  }

  return webhookHandlerPromise;
}
