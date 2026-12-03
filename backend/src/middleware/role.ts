import { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import { ApiError } from "../utils/apiError";

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new ApiError(401, "Not authenticated"));
  if (!roles.includes(req.user.role)) return next(new ApiError(403, "Forbidden: insufficient permissions"));
  next();
};
