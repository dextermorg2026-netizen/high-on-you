import { Request, Response, NextFunction } from "express";

export interface CustomHttpError extends Error {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export function errorHandler(
  err: CustomHttpError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode || 500;
  const code = err.code || "INTERNAL_SERVER_ERROR";
  const message = statusCode === 500 && process.env.NODE_ENV === "production"
    ? "An unexpected internal server error occurred."
    : err.message || "An unexpected error occurred.";

  console.error(`[Error] [${code}] ${statusCode}: ${err.message}`, err.stack);

  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
}
