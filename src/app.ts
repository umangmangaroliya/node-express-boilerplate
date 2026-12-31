import compression from "compression";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { loadEnv } from "./config/env.js";
import { arcjetMiddleware } from "./middleware/arcjet.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { rateLimiter } from "./middleware/rateLimiter.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { apiRouter } from "./routes/index.js";
import { logger } from "./utils/logger.js";

/**
 * Creates and configures the Express application instance.
 */
export function createApp(): Express {
  const env = loadEnv();
  const app = express();

  app.set("trust proxy", env.trustProxy);

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.headers["x-request-id"] as string,
    }),
  );
  app.use(helmet());

  const isWildcardOrigin = env.corsOrigin === "*";
  app.use(
    cors({
      origin: isWildcardOrigin
        ? "*"
        : env.corsOrigin
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean),
      credentials: !isWildcardOrigin,
    }),
  );
  app.use(compression());

  // Health check runs before rate limiting and Arcjet so probes are never blocked.
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use(rateLimiter);
  app.use(arcjetMiddleware);
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));

  app.use("/api/v1", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
