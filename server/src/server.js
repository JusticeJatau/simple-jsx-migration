// Load environment variables before importing the app and its Echo8V config.
import "dotenv/config";

import app from "./app.js";

const port = Number(process.env.PORT) || 3001;

const server = app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});

// Allow the process manager to stop the HTTP server cleanly.
function shutdown(signal) {
  console.log(`${signal} received. Closing HTTP server...`);

  server.close((error) => {
    if (error) {
      console.error("Error while closing HTTP server:", error);
      process.exitCode = 1;
      return;
    }

    process.exit(0);
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
