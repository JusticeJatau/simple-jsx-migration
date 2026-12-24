import "dotenv/config";

import app from "./app.js";

const port = Number(process.env.PORT) || 3001;

const server = app.listen(port, () => {
  console.log(`Tradish backend listening on port ${port}`);
});

function shutdown(signal) {
  console.log(`${signal} received. Closing HTTP server...`);
  server.close((error) => {
    if (error) {
      console.error("Error while closing HTTP server:", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
