import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/price.service";

export const list = asyncHandler(async (req, res) => res.json(await s.list(req.query)));
export const compare = asyncHandler(async (req, res) => res.json(await s.compare(req.query)));
export const history = asyncHandler(async (req, res) => res.json(await s.history(req.query)));
export const create = asyncHandler(async (req, res) => res.status(201).json(await s.create(req.body)));
export const update = asyncHandler(async (req, res) => res.json(await s.update(uuid.parse(req.params.id), req.body)));
export const remove = asyncHandler(async (req, res) => {
  await s.remove(uuid.parse(req.params.id));
  res.status(204).end();
});
