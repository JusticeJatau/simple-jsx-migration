/**
 * Echo8V Payment Hub Outbound Client Service
 *
 * Purpose:
 *   Wraps the existing `createEcho8VPaymentClient()` client from
 *   `"@echo8v/notifications/client"` for authenticated server-to-server requests
 *   to Echo8V Payment Hub.
 *
 * Role in Echo8V integration:
 *   Outbound layer ONLY. Handles:
 *   - `verifyAuth()`   -> `GET  /api/v1/payments/auth/verify`
 *   - `getPlans(query)` -> `GET  /api/v1/payments/plans`
 *   - `initialize(data)` -> `POST /api/v1/payments/initialize`
 *
 *   The underlying client automatically enforces:
 *   - `Authorization: Bearer <ECHO8V_API_KEY>` (kept in closure scope)
 *   - Origin locking to `ECHO8V_PAYMENT_HUB_URL`
 *   - Redirect blocking (prevents leaking credentials)
 *   - Request timeouts (`AbortController`)
 *   - Secret redaction in logs and `PaymentHubError` objects
 *   - Zero auto-retries on non-idempotent `initialize()` requests
 *
 *   NOTE: Do NOT invent unsupported methods (such as refund or verify transaction)
 *   here — only the three confirmed Payment Hub endpoints are supported.
 *
 * Communicates with:
 *   - Reads settings from `config/echo8v.js`.
 *   - Called by `controllers/paymentController.js`.
 *
 * Customization required:
 *   - Ensure `ECHO8V_API_KEY` and `ECHO8V_PAYMENT_HUB_URL` are set in `.env`.
 *   - OPTIONAL: Add application-specific request logging, metrics, or alerting
 *     around failed upstream calls (never log `ECHO8V_API_KEY`).
 *   - OPTIONAL: Add safe retry handling ONLY for idempotent reads (`getPlans`,
 *     `verifyAuth`) — NEVER automatically retry `initialize()`.
 */

import { createEcho8VPaymentClient } from "@echo8v/notifications/client";
import { echo8vConfig } from "../config/echo8v.js";

/** @type {ReturnType<typeof createEcho8VPaymentClient> | null} */
let cachedClient = null;

/**
 * Returns the lazily initialized Echo8V Payment Hub client singleton.
 * Lazy creation allows your server to load routes before calling the client
 * and surfaces `ConfigurationError` clearly if env vars are missing.
 *
 * @returns {ReturnType<typeof createEcho8VPaymentClient>}
 */
export function getPaymentHubClient() {
  if (!cachedClient) {
    cachedClient = createEcho8VPaymentClient({
      apiKey: echo8vConfig.apiKey || process.env.ECHO8V_API_KEY,
      baseUrl: echo8vConfig.paymentHubUrl || process.env.ECHO8V_PAYMENT_HUB_URL,
      timeoutMs: echo8vConfig.paymentHubTimeoutMs,
    });
  }
  return cachedClient;
}

/**
 * Verifies that `ECHO8V_API_KEY` is valid and the connected application is authorized.
 * Upstream endpoint: `GET /api/v1/payments/auth/verify`
 *
 * Security: Call ONLY from internal diagnostics, startup checks, or admin-only
 * server-side scripts. Do NOT expose as an unauthenticated public route.
 *
 * @returns {Promise<any>} Raw JSON response from Echo8V Payment Hub.
 */
export async function verifyPaymentHubAuth() {
  return getPaymentHubClient().verifyAuth();
}

/**
 * Retrieves available payment plans for the authenticated connected application.
 * Upstream endpoint: `GET /api/v1/payments/plans`
 *
 * @param {Record<string, string|number|boolean|null|undefined>} [query]
 *   Optional scalar query parameters forwarded to Echo8V Payment Hub.
 * @returns {Promise<any>} Raw JSON response from Echo8V Payment Hub.
 */
export async function fetchPaymentPlans(query) {
  // OPTIONAL: Add short-lived in-memory caching or request latency metrics here.
  return getPaymentHubClient().getPlans(query);
}

/**
 * Initializes a payment on Echo8V Payment Hub.
 * Upstream endpoint: `POST /api/v1/payments/initialize`
 *
 * The underlying SDK validates the local payload shape before making any
 * network request (throwing `PaymentHubError` with HTTP 400 and
 * `code: "ECHO8V_PAYMENT_HUB_BAD_REQUEST"` on invalid payloads). The Central
 * Payment Hub remains authoritative for app permissions, plan existence/status,
 * plan pricing, and Paystack initialization.
 *
 * For backwards compatibility with the Hub's legacy contract, `paymentHubClient`
 * accepts an omitted `paymentType` only when a non-empty `planId` is supplied,
 * treating it as a plan request. New integrations should always send
 * `paymentType` explicitly.
 *
 * Never auto-retried to avoid creating duplicate payments.
 *
 * @param {OneTimePaymentPayload | PlanPaymentPayload} paymentData
 * @returns {Promise<any>} Raw JSON response from Echo8V Payment Hub.
 *
 * @typedef {object} OneTimePaymentPayload
 * @property {"one_time"} paymentType - Must be `"one_time"`. Do NOT include `planId`.
 * @property {number} amount - Positive safe integer in the smallest currency unit (e.g., kobo for NGN: 150000 = 1,500.00 NGN).
 * @property {string} currency - Three-letter uppercase ISO currency code (e.g., `"NGN"`).
 * @property {string} userId - Required. Authenticated user ID from YOUR server session.
 * @property {string} customerEmail - Required. Valid customer email address.
 * @property {string} [customerName] - Optional customer display name.
 * @property {string} [callbackUrl] - Optional frontend redirect URL after checkout.
 * @property {string} [description] - Optional short payment description.
 * @property {Record<string, any>} [metadata] - Optional app-specific metadata (e.g., `{ orderId }`).
 *
 * @typedef {object} PlanPaymentPayload
 * @property {"plan"} paymentType - Must be `"plan"`. Do NOT include `amount` or `currency`.
 * @property {string} planId - Required. Echo8V Payment Hub plan identifier. Price & currency come from the Hub.
 * @property {string} userId - Required. Authenticated user ID from YOUR server session.
 * @property {string} customerEmail - Required. Valid customer email address.
 * @property {string} [customerName] - Optional customer display name.
 * @property {string} [callbackUrl] - Optional frontend redirect URL after checkout.
 * @property {string} [description] - Optional short subscription description.
 * @property {Record<string, any>} [metadata] - Optional app-specific metadata (e.g., `{ userId }`).
 */
export async function initializePayment(paymentData) {
  // OPTIONAL: Emit structured application audit logs (without PII/secrets) or
  // record upstream failures in your monitoring/APM tool.
  return getPaymentHubClient().initialize(paymentData);
}
