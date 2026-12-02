import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/farm.service";

export const list = asyncHandler(async (req, res) => res.json(await s.list(req.user!.id, req.query)));
export const create = asyncHandler(async (req, res) => res.status(201).json(await s.create(req.user!.id, req.body)));
export const update = asyncHandler(async (req, res) =>
  res.json(await s.update(req.user!.id, uuid.parse(req.params.id), req.body)));
export const remove = asyncHandler(async (req, res) => {
  await s.remove(req.user!.id, uuid.parse(req.params.id));
  res.status(204).end();
});
