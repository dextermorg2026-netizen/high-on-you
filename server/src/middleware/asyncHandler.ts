import { Request, Response, NextFunction, RequestHandler } from "express";

/** Express 4 does not catch rejected promises, so forward them to the error handler. */
export function asyncHandler(fn: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}
