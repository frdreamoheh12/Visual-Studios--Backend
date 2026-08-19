import { NextFunction, Request, Response } from "express";
import { validationResult, ValidationChain } from "express-validator";
import { ApiError } from "../utils/asyncHandler";

/**
 * Runs an array of express-validator chains, then rejects the request
 * with a 422 if any of them failed. Keeps controllers free of validation
 * boilerplate.
 */
export function validate(chains: ValidationChain[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    await Promise.all(chains.map((chain) => chain.run(req)));

    const result = validationResult(req);
    if (result.isEmpty()) return next();

    const details = result.array().map((e) => ({
      field: "path" in e ? (e as any).path : undefined,
      message: e.msg,
    }));

    next(new ApiError(422, "Please check the highlighted fields and try again.", details));
  };
}
