import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import multer from "multer";
import { Prisma } from "@prisma/client";
import { ApiError } from "../utils/apiError";
import { env } from "../config/env";

export const notFound = (_req: Request, _res: Response, next: NextFunction) =>
  next(new ApiError(404, "Route not found"));

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "Validation failed",
      errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    return res.status(tooBig ? 413 : 400).json({ message: tooBig ? "Image is too large (max 5 MB)" : "Invalid upload" });
  }
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return res.status(409).json({ message: "Record already exists" });
    if (err.code === "P2025") return res.status(404).json({ message: "Record not found" });
  }
  console.error(err);
  res.status(500).json({
    message: env.NODE_ENV === "production" ? "Internal server error" : String((err as Error)?.message),
  });
};
