import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { createDatabase } from "./db/database.js";
import { logger } from "./utils/logger.js";

const env = loadEnv();
const db = createDatabase(env.sqliteDbPath);
const app = createApp(db);

const server = app.listen(env.port, () => {
  logger.info(
    { port: env.port, env: env.nodeEnv, app: env.appName },
    "Server listening",
  );
});

function shutdown(signal: string): void {
  logger.info({ signal }, "Shutting down server");
  server.close((err) => {
    db.close();
    if (err) {
      logger.error({ err }, "Error while closing server");
      process.exit(1);
    }
    logger.info("Server closed");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled promise rejection");
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception");
  process.exit(1);
});
