import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/disease.service";

const cropIdSchema = z.string().uuid().optional();

export const detect = asyncHandler(async (req, res) => {
  const raw = typeof req.body?.cropId === "string" && req.body.cropId ? req.body.cropId : undefined;
  res.status(201).json(await s.detect(req.user!.id, req.file, cropIdSchema.parse(raw)));
});

export const history = asyncHandler(async (req, res) =>
  res.json(await s.history(req.user!, uuid.parse(req.params.userId), req.query)));
