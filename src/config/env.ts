import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  APP_NAME: z.string().min(1).default("node-initial"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  CORS_ORIGIN: z.string().min(1).default("*"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  ARCJET_KEY: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  ARCJET_MODE: z.enum(["LIVE", "DRY_RUN"]).default("DRY_RUN"),
  SQLITE_DB_PATH: z.string().trim().min(1).default("./data/app.db"),
});

export interface EnvConfig {
  nodeEnv: "development" | "production" | "test";
  appName: string;
  port: number;
  logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";
  corsOrigin: string;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  arcjetKey: string | undefined;
  arcjetMode: "LIVE" | "DRY_RUN";
  sqliteDbPath: string;
}

/**
 * Validates and returns typed environment configuration.
 * Throws immediately on invalid or missing required variables.
 */
export function loadEnv(): EnvConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return {
    nodeEnv: parsed.data.NODE_ENV,
    appName: parsed.data.APP_NAME,
    port: parsed.data.PORT,
    logLevel: parsed.data.LOG_LEVEL,
    corsOrigin: parsed.data.CORS_ORIGIN,
    rateLimitWindowMs: parsed.data.RATE_LIMIT_WINDOW_MS,
    rateLimitMax: parsed.data.RATE_LIMIT_MAX,
    arcjetKey: parsed.data.ARCJET_KEY,
    arcjetMode: parsed.data.ARCJET_MODE,
    sqliteDbPath: parsed.data.SQLITE_DB_PATH,
  };
}
