/**
 * Echo8V Outbound Payment Controller (Express)
 *
 * Purpose:
 *   Handles HTTP requests from YOUR frontend to initialize payments and list
 *   available payment plans through Echo8V Payment Hub.
 *
 * Role in Echo8V integration:
 *   Sits between your frontend and `services/paymentHubService.js`.
 *   Your frontend NEVER calls Echo8V Payment Hub directly and NEVER sees
 *   `ECHO8V_API_KEY`.
 *
 * Communicates with:
 *   - Mounted by `routes/paymentRoutes.js`.
 *   - Calls `initializePayment()` and `fetchPaymentPlans()` in
 *     `services/paymentHubService.js`.
 *
 * Customization required:
 *   - Replace the `TODO` user identity check with your authenticated session user.
 *   - Verify orders/carts/plans against your own database before initializing payment.
 *   - Never trust frontend-supplied prices for existing orders.
 */

import { ConfigurationError, PaymentHubError } from "@echo8v/notifications";
import {
  fetchPaymentPlans,
  initializePayment,
} from "../services/paymentHubService.js";

/**
 * Sends a safe JSON error response for outbound Payment Hub and config errors.
 * Never leaks stack traces, API keys, or sensitive internal details.
 *
 * @param {import("express").Response} res
 * @param {unknown} err
 */
function handlePaymentError(res, err) {
  if (err instanceof PaymentHubError) {
    const status =
      typeof err.statusCode === "number" && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : 502;
    return res.status(status).json({
      error: {
        code: err.code || "ECHO8V_PAYMENT_HUB_ERROR",
        message: err.message || "Echo8V Payment Hub request failed.",
      },
    });
  }

  if (err instanceof ConfigurationError) {
    return res.status(500).json({
      error: {
        code: "ECHO8V_CONFIGURATION_ERROR",
        message: "Payment integration is not properly configured on the server.",
      },
    });
  }

  return res.status(500).json({
    error: {
      code: "ECHO8V_INTERNAL_ERROR",
      message: "Unable to process payment request right now.",
    },
  });
}

/**
 * Validates and builds the outbound payload sent to `POST /api/v1/payments/initialize`.
 *
 * Rejects fields managed by Echo8V Payment Hub (`applicationId`, `paymentModes`)
 * and enforces the mode-specific rules for `one_time` vs `plan` payments.
 *
 * @param {Record<string, any>} body
 * @param {string|undefined} authenticatedUserId
 * @returns {{ ok: true, payload: Record<string, any> } | { ok: false, message: string }}
 */
function buildInitializationPayload(body, authenticatedUserId) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }

  const { paymentType } = body;
  if (paymentType !== "one_time" && paymentType !== "plan") {
    return {
      ok: false,
      message: "Field 'paymentType' is required and must be 'one_time' or 'plan'.",
    };
  }

  // Security: Prefer the authenticated user ID from your server session/JWT
  // instead of trusting `body.userId` directly from the client.
  const userId =
    typeof authenticatedUserId === "string" && authenticatedUserId.trim()
      ? authenticatedUserId.trim()
      : typeof body.userId === "string" && body.userId.trim()
        ? body.userId.trim()
        : "";
  if (!userId) {
    return { ok: false, message: "Payment initialization requires a non-empty 'userId'." };
  }

  const customerEmail =
    typeof body.customerEmail === "string" ? body.customerEmail.trim() : "";
  if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return { ok: false, message: "Payment initialization requires a valid 'customerEmail'." };
  }

  // Never allow callers to supply applicationId or paymentModes — the Payment Hub
  // derives the connected application from ECHO8V_API_KEY.
  const payload = {
    paymentType,
    userId,
    customerEmail,
    ...(typeof body.customerName === "string" && body.customerName.trim()
      ? { customerName: body.customerName.trim() }
      : {}),
    ...(typeof body.callbackUrl === "string" && body.callbackUrl.trim()
      ? { callbackUrl: body.callbackUrl.trim() }
      : {}),
    ...(typeof body.description === "string" && body.description.trim()
      ? { description: body.description.trim() }
      : {}),
    ...(body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
      ? { metadata: body.metadata }
      : {}),
  };

  if (paymentType === "one_time") {
    if (body.planId !== undefined) {
      return {
        ok: false,
        message: "Do not include 'planId' in a 'one_time' payment request.",
      };
    }
    if (!Number.isSafeInteger(body.amount) || body.amount <= 0) {
      return {
        ok: false,
        message:
          "For 'one_time' payments, 'amount' must be a positive safe integer in the smallest currency unit (e.g., kobo for NGN).",
      };
    }
    const currency =
      typeof body.currency === "string" ? body.currency.trim().toUpperCase() : "";
    if (!currency || !/^[A-Z]{3}$/.test(currency)) {
      return {
        ok: false,
        message:
          "For 'one_time' payments, 'currency' must be a three-letter uppercase ISO currency code (e.g., 'NGN').",
      };
    }
    payload.amount = body.amount;
    payload.currency = currency;
  } else {
    if (typeof body.planId !== "string" || !body.planId.trim()) {
      return {
        ok: false,
        message: "For 'plan' payments, 'planId' is required.",
      };
    }
    if (body.amount !== undefined || body.currency !== undefined) {
      return {
        ok: false,
        message:
          "Do not supply 'amount' or 'currency' for 'plan' payments — authoritative price and currency are determined by Echo8V Payment Hub.",
      };
    }
    payload.planId = body.planId.trim();
  }

  return { ok: true, payload };
}

/**
 * Controller for `POST /api/v1/initialize`
 *
 * Caller:
 *   Your frontend application (NOT Echo8V Payment Hub).
 *
 * Authentication:
 *   OPTIONAL (Strongly recommended): Protect this route with your app's
 *   session/JWT auth middleware and pass `req.user.id` instead of trusting
 *   `req.body.userId`.
 *
 * Request body — One-time payment:
 *   {
 *     paymentType: "one_time",
 *     amount: 150000,               // Required. Positive safe integer (150000 kobo = 1,500.00 NGN)
 *     currency: "NGN",              // Required. 3-letter uppercase ISO code (normalized from lowercase)
 *     userId: "user_123",           // Required. Replace with authenticated server-side user ID
 *     customerEmail: "a@b.com",     // Required. Valid email address
 *     customerName: "Customer",     // Optional
 *     callbackUrl: "https://...",   // Optional frontend redirect URL after checkout
 *     description: "Order payment", // Optional
 *     metadata: { orderId: "123" }  // Optional
 *   }
 *   Do NOT include `planId`, `applicationId`, or `paymentModes`.
 *
 * Request body — Plan payment:
 *   {
 *     paymentType: "plan",
 *     planId: "plan_123",           // Required. Price/currency come from Payment Hub
 *     userId: "user_123",           // Required. Replace with authenticated server-side user ID
 *     customerEmail: "a@b.com",     // Required. Valid email address
 *     customerName: "Customer",     // Optional
 *     callbackUrl: "https://...",   // Optional frontend redirect URL after checkout
 *     description: "Subscription",  // Optional
 *     metadata: { userId: "123" }   // Optional
 *   }
 *   Do NOT include `amount`, `currency`, `applicationId`, or `paymentModes`.
 *
 * Response:
 *   - 200: Verbatim JSON payload returned by Echo8V Payment Hub.
 *   - 400: Invalid payment request payload.
 *   - 401/403/502/503/504: Upstream Payment Hub error (secret-redacted).
 *   - 500: Missing server configuration or unexpected error.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 */
export async function handleInitializePayment(req, res) {
  try {
    // TODO: Extract your authenticated user ID from session/JWT middleware:
    // const authenticatedUserId = req.user?.id;
    const authenticatedUserId = undefined;

    // OPTIONAL: Add pre-initialization checks before calling Echo8V Payment Hub:
    // - Check that the customer's account is active and allowed to pay.
    // - Verify that the referenced order/cart exists and recompute `amount` server-side.
    // - Prevent duplicate payment initialization for an already-paid order.
    // - Enforce application-specific min/max payment limits or rate limits.

    const built = buildInitializationPayload(req.body, authenticatedUserId);
    if (!built.ok) {
      return res.status(400).json({
        error: {
          code: "ECHO8V_INVALID_PAYMENT_REQUEST",
          message: built.message,
        },
      });
    }

    const result = await initializePayment(built.payload);

    // OPTIONAL: Save the returned payment reference to your local database with
    // status "pending" so `validateTransaction()` can match it when the webhook arrives.

    return res.status(200).json(result);
  } catch (err) {
    return handlePaymentError(res, err);
  }
}

/**
 * Controller for `GET /api/v1/plans`
 *
 * Caller:
 *   Your frontend application.
 *
 * Response:
 *   - 200: Verbatim JSON plans payload returned by Echo8V Payment Hub.
 *   - 401/403/502/503/504: Upstream Payment Hub error (secret-redacted).
 *   - 500: Missing server configuration or unexpected error.
 *
 * Security:
 *   Fetches plans server-side using `ECHO8V_API_KEY` so the API key is never
 *   exposed to browser clients.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 */
export async function handleGetPlans(req, res) {
  try {
    // Forward only simple scalar query parameters to the Payment Hub client.
    /** @type {Record<string, string>} */
    const query = {};
    if (req.query && typeof req.query === "object") {
      for (const [key, value] of Object.entries(req.query)) {
        if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
          query[key] = String(value);
        }
      }
    }

    const plans = await fetchPaymentPlans(Object.keys(query).length > 0 ? query : undefined);
    return res.status(200).json(plans);
  } catch (err) {
    return handlePaymentError(res, err);
  }
}
