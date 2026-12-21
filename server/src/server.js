import app from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, () => {
  console.log(`[Tradish API] Listening on http://localhost:${env.port}`);
  console.log(`[Tradish API] Environment: ${env.nodeEnv}`);
});

function shutdown(signal) {
  console.log(`[Tradish API] ${signal} received. Closing server...`);
  server.close((error) => {
    if (error) {
      console.error("[Tradish API] Shutdown failed:", error);
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
