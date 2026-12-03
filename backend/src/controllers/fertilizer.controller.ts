import { asyncHandler } from "../utils/asyncHandler";
import * as s from "../services/fertilizer.service";

export const recommend = asyncHandler(async (req, res) =>
  res.status(201).json(await s.recommend(req.user!.id, req.body.cropId)));
export const history = asyncHandler(async (req, res) => res.json(await s.history(req.user!.id, req.query)));
