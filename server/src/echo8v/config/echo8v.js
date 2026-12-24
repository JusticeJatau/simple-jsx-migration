/**
 * Echo8V Integration Configuration
 *
 * Purpose:
 *   Centralizes non-secret Echo8V configuration values loaded from environment
 *   variables for both outbound Payment Hub calls and inbound webhook verification.
 *
 * Role in Echo8V integration:
 *   Single source of truth imported by `services/paymentHubService.js` and
 *   `services/echo8vNotificationService.js`.
 *
 * Customization required:
 *   - Set all required environment variables in your server environment (`.env`).
 *   - Never hardcode API keys, webhook secrets, or database passwords in this file.
 *   - Review `mismatchBehavior`, `timestampToleranceSeconds`, and `unknownEventBehavior`.
 */

export const echo8vConfig = {
  /**
   * Connected application ID slug registered in Echo8V Payment Hub.
   * Must match the `X-Echo8V-App-ID` header on incoming webhooks.
   * Source: `process.env.ECHO8V_APP_ID`
   */
  applicationId: process.env.ECHO8V_APP_ID || "",

  /**
   * HMAC-SHA256 signing secret for incoming Echo8V webhook notifications.
   * Kept separate from `ECHO8V_API_KEY`.
   * Source: `process.env.ECHO8V_WEBHOOK_SECRET`
   */
  webhookSecret: process.env.ECHO8V_WEBHOOK_SECRET || "",

  /**
   * Optional prior webhook signing secret retained during Echo8V's 24-hour
   * secret rotation window. Leave empty when not rotating secrets.
   * Source: `process.env.ECHO8V_PREVIOUS_WEBHOOK_SECRET`
   */
  previousWebhookSecret: process.env.ECHO8V_PREVIOUS_WEBHOOK_SECRET || "",

  /**
   * Outbound Echo8V Payment Hub API key (`e8v_app_ID.RAW_SECRET`).
   * Used only by server-side calls via `createEcho8VPaymentClient()`.
   * Source: `process.env.ECHO8V_API_KEY`
   */
  apiKey: process.env.ECHO8V_API_KEY || "",

  /**
   * Base URL of your Echo8V Payment Hub instance (e.g. `https://pay.example.com`).
   * Must use https:// or http:// with no embedded credentials or query string.
   * Source: `process.env.ECHO8V_PAYMENT_HUB_URL`
   */
  paymentHubUrl: process.env.ECHO8V_PAYMENT_HUB_URL || "",

  /**
   * Maximum allowed clock skew (seconds) for incoming `X-Echo8V-Timestamp`.
   * Echo8V Payment Hub defaults to 300 seconds (5 minutes).
   */
  timestampToleranceSeconds: 300,

  /**
   * Processing lease duration (milliseconds) for atomic idempotency claims.
   * Prevents concurrent workers from processing the same event simultaneously.
   */
  leaseDurationMs: 60_000,

  /**
   * How to respond when `validateTransaction()` rejects a notification:
   * - `"acknowledge"` (default): Quarantines the event and returns HTTP 202 so
   *   Echo8V stops retrying a mismatched transaction automatically.
   * - `"reject"`: Quarantines the event and returns HTTP 422.
   */
  mismatchBehavior: /** @type {"acknowledge"|"reject"} */ ("acknowledge"),

  /**
   * How to handle unrecognized event names:
   * - `"reject"` (default): Returns HTTP 400.
   * - `"ignore"`: Returns HTTP 202 without invoking callbacks.
   */
  unknownEventBehavior: /** @type {"reject"|"ignore"} */ ("reject"),

  /**
   * Outbound Payment Hub HTTP request timeout in milliseconds (>= 100).
   */
  paymentHubTimeoutMs: 15_000,
};

/**
 * Checks whether all required Echo8V environment variables are present.
 * Returns ONLY variable names — never logs or returns secret values.
 *
 * OPTIONAL: Call during server startup to fail fast on missing configuration.
 *
 * @returns {{ ok: boolean, missing: string[] }}
 */
export function validateEcho8VEnv() {
  const required = [
    ["ECHO8V_APP_ID", echo8vConfig.applicationId],
    ["ECHO8V_WEBHOOK_SECRET", echo8vConfig.webhookSecret],
    ["ECHO8V_API_KEY", echo8vConfig.apiKey],
    ["ECHO8V_PAYMENT_HUB_URL", echo8vConfig.paymentHubUrl],
  ];

  const missing = required
    .filter(([, value]) => !value || !String(value).trim())
    .map(([name]) => name);

  return {
    ok: missing.length === 0,
    missing,
  };
}
