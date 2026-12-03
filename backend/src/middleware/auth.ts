import { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import { verifyAccess } from "../utils/jwt";
import { ApiError } from "../utils/apiError";

declare global {
  namespace Express {
    interface Request { user?: { id: string; role: Role } }
  }
}

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(new ApiError(401, "Missing access token"));
  try {
    const p = verifyAccess(header.slice(7));
    req.user = { id: p.sub, role: p.role };
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired access token"));
  }
};
