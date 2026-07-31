import { NextFunction, Request, Response, RequestHandler } from "express";

// This is the actual signature of our controller methods.
// They take a request and response, and return a promise.
// They don't use `next` directly.
type ControllerMethod<Req extends Request = Request> = (
  req: Req,
  res: Response
) => Promise<any>;

/**
 * Wraps an async Express controller method so rejected promises are forwarded to
 * the error-handling middleware instead of crashing the process.
 */
export function asyncHandler<Req extends Request>(fn: ControllerMethod<Req>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    // We cast the request and call the controller method.
    // The `.catch(next)` is the crucial part that handles async errors.
    fn(req as Req, res).catch(next);
  };
}
