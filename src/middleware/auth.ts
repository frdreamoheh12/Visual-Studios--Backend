import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { verifyToken } from "../utils/jwt";
import { ApiError } from "../utils/asyncHandler";
import { User } from "../models/User";

export interface AuthedRequest extends Request {
  userId?: string;
  userRole?: "user" | "admin";
}

/**
 * Reads the JWT from the httpOnly cookie (preferred) or the Authorization
 * header, verifies it, and attaches the user id/role to the request.
 * Never trust anything the frontend claims about the current user - the
 * token is the only source of truth.
 */
export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[env.cookieName] ?? extractBearerToken(req);

    if (!token) {
      throw new ApiError(401, "You must be signed in to do that.");
    }

    const payload = verifyToken(token);

    const user = await User.findById(payload.sub).select("_id role isBanned");
    if (!user) {
      throw new ApiError(401, "Your session is no longer valid. Please sign in again.");
    }
    if (user.isBanned) {
      throw new ApiError(403, "This account has been suspended.");
    }

    req.userId = user._id.toString();
    req.userRole = user.role;
    next();
  } catch (error) {
    next(new ApiError(401, "Your session has expired. Please sign in again."));
  }
}

/** Optional auth: attaches the user if present, but never blocks the request. */
export async function attachUserIfPresent(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[env.cookieName] ?? extractBearerToken(req);
    if (!token) return next();

    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).select("_id role isBanned");
    if (user && !user.isBanned) {
      req.userId = user._id.toString();
      req.userRole = user.role;
    }
    next();
  } catch {
    next();
  }
}

export function requireAdmin(req: AuthedRequest, _res: Response, next: NextFunction) {
  if (req.userRole !== "admin") {
    return next(new ApiError(403, "Admin access required."));
  }
  next();
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length);
  }
  return undefined;
}
