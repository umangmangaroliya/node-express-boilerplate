import type { DatabaseSync } from "node:sqlite";
import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  type CreateTaskInput,
  type UpdateTaskInput,
  createTaskBodySchema,
  taskIdParamsSchema,
  updateTaskBodySchema,
} from "../schemas/task.schema.js";
import { TaskService } from "../services/task.service.js";
import { AppError } from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Creates the `/tasks` CRUD router backed by the given SQLite database.
 */
export function createTaskRouter(db: DatabaseSync): Router {
  const router = Router();
  const taskService = new TaskService(db);

  router.get(
    "/",
    asyncHandler(async (_req, res) => {
      const tasks = taskService.list();
      res.status(200).json({ data: tasks });
    }),
  );

  router.get(
    "/:id",
    validate({ params: taskIdParamsSchema }),
    asyncHandler(async (req, res, next) => {
      const id = Number(req.params.id);
      const task = taskService.getById(id);
      if (!task) {
        next(new AppError(`Task ${id} not found`, 404));
        return;
      }
      res.status(200).json({ data: task });
    }),
  );

  router.post(
    "/",
    validate({ body: createTaskBodySchema }),
    asyncHandler(async (req, res) => {
      const task = taskService.create(req.body as CreateTaskInput);
      res.status(201).json({ data: task });
    }),
  );

  router.patch(
    "/:id",
    validate({ params: taskIdParamsSchema, body: updateTaskBodySchema }),
    asyncHandler(async (req, res, next) => {
      const id = Number(req.params.id);
      const task = taskService.update(id, req.body as UpdateTaskInput);
      if (!task) {
        next(new AppError(`Task ${id} not found`, 404));
        return;
      }
      res.status(200).json({ data: task });
    }),
  );

  router.delete(
    "/:id",
    validate({ params: taskIdParamsSchema }),
    asyncHandler(async (req, res, next) => {
      const id = Number(req.params.id);
      const deleted = taskService.delete(id);
      if (!deleted) {
        next(new AppError(`Task ${id} not found`, 404));
        return;
      }
      res.status(204).send();
    }),
  );

  return router;
}
