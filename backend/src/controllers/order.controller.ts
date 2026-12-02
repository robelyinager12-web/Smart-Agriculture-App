import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/order.service";

export const create = asyncHandler(async (req, res) => res.status(201).json(await s.create(req.user!, req.body)));
export const list = asyncHandler(async (req, res) => res.json(await s.list(req.user!, req.query)));
export const get = asyncHandler(async (req, res) => res.json(await s.get(req.user!, uuid.parse(req.params.id))));
export const updateStatus = asyncHandler(async (req, res) =>
  res.json(await s.updateStatus(req.user!, uuid.parse(req.params.id), req.body.status)));
