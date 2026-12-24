# Echo8V Integration Setup Guide (Express.js)

This project was scaffolded with `@echo8v/notifications` for **Express.js** using **MongoDB** storage.

The integration supports both directions of communication:

1. **Outbound (Your Backend -> Echo8V Payment Hub):** Initialize payments and fetch payment plans using `createEcho8VPaymentClient()`.
2. **Inbound (Echo8V Payment Hub -> Your Backend):** Receive, verify, deduplicate, validate, and process signed Echo8V payment notifications.

---

## Important: Three Distinct Endpoints

Do not confuse these three URLs:

| Endpoint | Owner | Purpose |
| --- | --- | --- |
| `POST /api/v1/initialize` | **Your application backend** | Called by your frontend to start a one-time or plan payment. |
| `GET /api/v1/plans` | **Your application backend** | Called by your frontend to list available payment plans. |
| `POST /api/webhooks/echo8v` | **Your application backend** | Receives signed payment notifications from **Echo8V Payment Hub**. |
| `POST /api/v1/webhooks/paystack` | **Echo8V Payment Hub** (NOT your app) | Receives raw Paystack webhooks inside the Payment Hub itself. Never expose this as your app's webhook receiver. |

---

## 1. What Was Generated

- `echo8v/config/echo8v.js`
- `echo8v/storage/echo8vStorage.js`
- `echo8v/services/paymentHubService.js`
- `echo8v/services/echo8vNotificationService.js`
- `echo8v/controllers/paymentController.js`
- `echo8v/controllers/notificationController.js`
- `echo8v/routes/paymentRoutes.js`
- `echo8v/routes/echo8vWebhookRoutes.js`
- `.env.example`
- `ECHO8V_SETUP.md`

---

## 2. Database Driver Setup

Install the database driver if not already installed:

```bash
npm install mongodb
```

Storage configuration lives in `echo8v/storage/echo8vStorage.js` and delegates directly to `createStorageAdapter()` from `@echo8v/notifications/storage-adapters`.

---

## 3. Configure Environment Variables

Add the required variables to your server environment (for example, your local `.env` file). Never commit real credentials or expose them to browser bundles.

```env
# =============================================================================
# Echo8V Notifications — Environment Variable Template
# Copy needed keys into your local .env file and NEVER commit real secrets.
# All variables below are SERVER-SIDE ONLY.
# =============================================================================

# 1. Echo8V connected application identity
ECHO8V_APP_ID=

# 2. Inbound webhook authentication (Payment Hub -> your backend)
# HMAC-SHA256 signing secret configured for your app in Echo8V Payment Hub.
ECHO8V_WEBHOOK_SECRET=
# Optional prior secret kept during the 24-hour secret rotation window.
ECHO8V_PREVIOUS_WEBHOOK_SECRET=

# 3. Outbound Payment Hub authentication (your backend -> Payment Hub)
# API key format from Echo8V Payment Hub: e8v_app_ID.RAW_SECRET
ECHO8V_API_KEY=
# Base URL of your Echo8V Payment Hub deployment (no trailing query string).
ECHO8V_PAYMENT_HUB_URL=

# 4. Selected database connection (MongoDB — requires `mongodb`)
MONGODB_URI=
# Optional: database name override if not included in MONGODB_URI.
# ECHO8V_MONGODB_DB=
```

Credential separation reminder:
- `ECHO8V_API_KEY` authenticates **outbound** requests from your backend to Echo8V Payment Hub (`Authorization: Bearer ...`).
- `ECHO8V_WEBHOOK_SECRET` (and optional `ECHO8V_PREVIOUS_WEBHOOK_SECRET`) verifies **inbound** HMAC-SHA256 webhook signatures from Echo8V Payment Hub.
- `ECHO8V_APP_ID` must match the application slug configured in Echo8V Payment Hub.

---

## 4. Route Mounting

Mount the generated routers inside `server.js` (**never overwrite your existing server file automatically**):

```js
import express from "express";
import echo8vWebhookRoutes from "./echo8v/routes/echo8vWebhookRoutes.js";
import paymentRoutes from "./echo8v/routes/paymentRoutes.js";

const app = express();

// 1. CRITICAL: Mount the Echo8V webhook route BEFORE global express.json()
//    and BEFORE user session/JWT auth middleware so raw bytes are preserved.
app.use("/api/webhooks", echo8vWebhookRoutes);

// 2. Register standard JSON middleware and application routes after the webhook.
app.use(express.json());
app.use("/api/v1", paymentRoutes);
```

Final endpoints exposed by your application:
- `POST /api/v1/initialize` — frontend calls this to start a payment
- `GET  /api/v1/plans` — frontend calls this to list available plans
- `POST /api/webhooks/echo8v` — Echo8V Payment Hub sends signed notifications here

---

## 5. Implement Local Transaction Validation (Required)

Open `echo8v/controllers/notificationController.js` and replace the safe `TODO` placeholder inside `validateTransaction()`.

By default, the generated validator returns `{ valid: false }` so no order or subscription is ever fulfilled automatically before you connect your own database.

Verify all applicable fields against your local payment/order record:
1. `notification.transaction.reference` exists in your database.
2. `notification.transaction.amount` matches the expected amount (smallest currency unit, e.g., kobo for NGN).
3. `notification.transaction.currency` matches the expected currency code (e.g., `"NGN"`).
4. `notification.customer.userId` matches the user who initiated the payment.
5. Associated plan or product (`notification.transaction.planId`) matches, when applicable.
6. The transaction has not already been fulfilled (for `payment.successful`).

---

## 6. Implement Payment Lifecycle Callbacks

Open `echo8v/controllers/notificationController.js` and implement your idempotent database updates:

- `onPaymentSuccessful(notification, context)` — mark the local payment/order as paid and grant entitlements atomically (conditional update such as `WHERE status = 'pending'`).
- `onPaymentFailed(notification, context)` — record the failure status and reason without granting entitlements.
- `onPaymentRefunded(notification, context)` — record the refund and reverse or adjust applicable entitlements.

> **Delivery guarantee:** Echo8V webhook processing provides **at-least-once** callback execution. Always make database updates atomic and conditional so replayed or retried deliveries cannot double-fulfil an order or double-credit a balance.

---

## 7. Initialize a One-Time Payment

Your frontend sends a request to `POST /api/v1/initialize` on **your backend** (never directly to Echo8V Payment Hub):

```json
{
  "paymentType": "one_time",
  "amount": 150000,
  "currency": "NGN",
  "userId": "user_123",
  "customerEmail": "customer@example.com",
  "customerName": "Customer Name",
  "callbackUrl": "https://your-app.example/payment/callback",
  "description": "Order payment",
  "metadata": {
    "orderId": "order_123"
  }
}
```

Rules:
- Required fields: `paymentType` (`"one_time"`), `amount`, `currency`, `userId`, and `customerEmail`.
- `amount` must be a **positive safe integer in the smallest currency unit** (for NGN, `150000` kobo = `1,500.00 NGN`).
- `currency` must be a **three-letter uppercase ISO currency code** (e.g., `"NGN"`).
- Optional fields: `customerName`, `callbackUrl`, `description`, `metadata`.
- Do **not** include `planId`, `applicationId`, or `paymentModes` — Echo8V Payment Hub derives the connected application from `ECHO8V_API_KEY`.
- Do **not** trust a frontend-supplied `userId` in production. Replace it with your authenticated server-side session user ID.

---

## 8. Initialize a Plan Payment

```json
{
  "paymentType": "plan",
  "planId": "plan_123",
  "userId": "user_123",
  "customerEmail": "customer@example.com",
  "customerName": "Customer Name",
  "callbackUrl": "https://your-app.example/payment/callback",
  "description": "Subscription payment",
  "metadata": {
    "userId": "user_123"
  }
}
```

Rules:
- Required fields: `paymentType` (`"plan"`), `planId`, `userId`, and `customerEmail`.
- Plan price and currency are determined by Echo8V Payment Hub from its stored app-owned active plan.
- Do **not** supply `amount` or `currency` for a plan payment.
- Do **not** send `applicationId` or `paymentModes`.
- The underlying SDK accepts an omitted `paymentType` only for legacy plan requests containing a non-empty `planId`; new integrations should always send `paymentType: "plan"` explicitly.
- Both the generated controller and `createEcho8VPaymentClient().initialize()` reject malformed payloads locally with HTTP `400` (`ECHO8V_PAYMENT_HUB_BAD_REQUEST`) before making any network request.

---

## 9. Retrieve Payment Plans

Call `GET /api/v1/plans` on your backend. It calls `paymentClient.getPlans()` on the server using `ECHO8V_API_KEY` and returns the Payment Hub response without exposing your API key.

---

## 10. How the Incoming Webhook Works

1. Echo8V Payment Hub sends a signed `POST` request to `https://your-domain.com/api/webhooks/echo8v` with headers:
   - `X-Echo8V-Timestamp`
   - `X-Echo8V-Signature` (and optional `X-Echo8V-Signature-Previous` during secret rotation)
   - `X-Echo8V-Event-ID`
   - `X-Echo8V-Delivery-ID`
   - `X-Echo8V-Event`
   - `X-Echo8V-App-ID`
2. The generated route preserves the **exact raw request bytes** (via `express.raw()` in Express or `request.arrayBuffer()` in Next.js).
3. `@echo8v/notifications` verifies the timestamp window, HMAC-SHA256 signature over `${timestamp}.${rawBody}`, `applicationId`, payload schema, and event/status consistency (`payment.successful -> Successful`, `payment.failed -> Failed`, `payment.refunded -> Refunded`).
4. Storage atomically claims the event ID to prevent duplicate concurrent execution.
5. Your `validateTransaction()` runs, followed by the matching callback, and the processed status is persisted before acknowledging `200 OK`.

---

## 11. Configure Your Notification URL in Echo8V Payment Hub

In your Echo8V Payment Hub application settings:
- Set the **Notification URL** to `https://your-public-domain.com/api/webhooks/echo8v`.
- Ensure the configured **Application ID** matches `ECHO8V_APP_ID`.
- Ensure the configured **Webhook Secret** matches `ECHO8V_WEBHOOK_SECRET`.

---

## 12. Verify Your Integration

Run the built-in diagnostic command:

```bash
npx @echo8v/notifications doctor
```

Test outbound API connectivity safely from server-side code by calling `verifyPaymentHubAuth()` (which invokes `paymentClient.verifyAuth()` against `GET /api/v1/payments/auth/verify`). Do **not** expose `verifyAuth` as an unauthenticated public endpoint.

To verify your webhook endpoint locally:
1. Start your server with all environment variables set.
2. Send a signed `POST /api/webhooks/echo8v` request using `computeEcho8VSignature(secret, timestamp, rawBody)` from `@echo8v/notifications`.
3. Confirm missing or invalid signatures return HTTP `401`.
4. Confirm malformed JSON payloads return HTTP `400`.
5. Confirm unimplemented `validateTransaction` safely quarantines the event (`202` by default) instead of fulfilling it.

---

## 13. Troubleshooting

- **`ECHO8V_RAW_BODY_REQUIRED` (HTTP 500) in Express:** Global `express.json()` ran before the webhook route. Mount `echo8vWebhookRoutes` on `/api/webhooks` **before** `app.use(express.json())`.
- **`ECHO8V_INVALID_SIGNATURE` (HTTP 401):** Check that `ECHO8V_WEBHOOK_SECRET` matches the Payment Hub, ensure proxies/middleware do not re-serialize the JSON body, and verify server clock synchronization (default tolerance is 300 seconds).
- **`ECHO8V_APPLICATION_MISMATCH` (HTTP 403):** Confirm `ECHO8V_APP_ID` matches the `X-Echo8V-App-ID` header sent by Payment Hub.
- **Storage error in production:** `MemoryStorageAdapter` is blocked when `NODE_ENV=production`. Configure PostgreSQL, MongoDB, MySQL, or SQLite.
- **Database driver missing:** Run the install command listed in section 2 (`npm install pg`, `mongodb`, `mysql2`, or `better-sqlite3`).
- **`ECHO8V_PAYMENT_HUB_UNAUTHORIZED` (HTTP 401):** Confirm `ECHO8V_API_KEY` is valid and matches the target `ECHO8V_PAYMENT_HUB_URL`.
