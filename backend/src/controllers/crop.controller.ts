import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/crop.service";

export const list = asyncHandler(async (req, res) => res.json(await s.list(req.user!.id, req.query)));
export const get = asyncHandler(async (req, res) => res.json(await s.get(req.user!.id, uuid.parse(req.params.id))));
export const create = asyncHandler(async (req, res) => res.status(201).json(await s.create(req.user!.id, req.body)));
export const update = asyncHandler(async (req, res) =>
  res.json(await s.update(req.user!.id, uuid.parse(req.params.id), req.body)));
export const remove = asyncHandler(async (req, res) => {
  await s.remove(req.user!.id, uuid.parse(req.params.id));
  res.status(204).end();
});
export const addActivity = asyncHandler(async (req, res) =>
  res.status(201).json(await s.addActivity(req.user!.id, uuid.parse(req.params.id), req.body)));
export const listActivities = asyncHandler(async (req, res) =>
  res.json(await s.listActivities(req.user!.id, uuid.parse(req.params.id), req.query)));
