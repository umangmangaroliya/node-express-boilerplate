import type { DatabaseSync } from "node:sqlite";
import { Router } from "express";
import { createTaskRouter } from "./tasks.js";

/**
 * Creates the `/api/v1` router with all mounted resource routers.
 */
export function createApiRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.status(200).json({ message: "API v1 ready" });
  });

  router.use("/tasks", createTaskRouter(db));

  return router;
}
