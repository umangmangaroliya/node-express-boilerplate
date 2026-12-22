import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/appError.js";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Validates `req.body`, `req.query`, and `req.params` against Zod schemas.
 * Forwards a 400 AppError if validation fails.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: string[] = [];

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map(
            (i) => `body.${i.path.join(".")}: ${i.message}`,
          ),
        );
      } else {
        req.body = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map(
            (i) => `query.${i.path.join(".")}: ${i.message}`,
          ),
        );
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map(
            (i) => `params.${i.path.join(".")}: ${i.message}`,
          ),
        );
      }
    }

    if (errors.length > 0) {
      next(new AppError(`Validation error: ${errors.join("; ")}`, 400));
      return;
    }

    next();
  };
}
