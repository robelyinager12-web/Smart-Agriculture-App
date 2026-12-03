import { asyncHandler } from "../utils/asyncHandler";
import * as s from "../services/weather.service";

export const current = asyncHandler(async (req, res) => res.json(await s.current(req.query)));
export const forecast = asyncHandler(async (req, res) => res.json(await s.forecast(req.query)));
