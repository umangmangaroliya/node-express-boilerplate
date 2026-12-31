import type { DatabaseSync } from "node:sqlite";
import compression from "compression";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { loadEnv } from "./config/env.js";
import { createDatabase } from "./db/database.js";
import { arcjetMiddleware } from "./middleware/arcjet.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { rateLimiter } from "./middleware/rateLimiter.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { createApiRouter } from "./routes/index.js";
import { logger } from "./utils/logger.js";

/**
 * Creates and configures the Express application instance.
 */
export function createApp(db?: DatabaseSync): Express {
  const env = loadEnv();
  const database = db ?? createDatabase(env.sqliteDbPath);
  const app = express();

  app.set("trust proxy", 1);

  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.corsOrigin === "*"
          ? true
          : env.corsOrigin.split(",").map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(rateLimiter);
  app.use(arcjetMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.headers["x-request-id"] as string,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/v1", createApiRouter(database));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
