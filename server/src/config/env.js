import "dotenv/config";

const port = Number.parseInt(process.env.PORT || "4000", 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port between 1 and 65535.");
}

const clientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.NODE_ENV === "production" && clientOrigins.length === 0) {
  throw new Error("CLIENT_ORIGIN must contain at least one allowed frontend origin in production.");
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port,
  clientOrigins,
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  echo8vApiKey: process.env.ECHO8V_API_KEY,
  echo8vAppId: process.env.ECHO8V_APP_ID,
  echo8vPaymentHubUrl: process.env.ECHO8V_PAYMENT_HUB_URL,
});
