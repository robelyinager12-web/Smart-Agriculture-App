import { asyncHandler } from "../utils/asyncHandler";
import * as s from "../services/ai.service";

export const chat = asyncHandler(async (req, res) => res.json(await s.chat(req.body)));
export const recommendCrops = asyncHandler(async (req, res) =>
  res.json(await s.recommendCrops(req.user!.id, req.body)));
