import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/product.service";

export const categories = asyncHandler(async (_req, res) => res.json(await s.categories()));
export const list = asyncHandler(async (req, res) => res.json(await s.list(req.user!, req.query)));
export const get = asyncHandler(async (req, res) => res.json(await s.get(req.user!, uuid.parse(req.params.id))));
export const create = asyncHandler(async (req, res) => res.status(201).json(await s.create(req.user!, req.body)));
export const update = asyncHandler(async (req, res) =>
  res.json(await s.update(req.user!, uuid.parse(req.params.id), req.body)));
export const remove = asyncHandler(async (req, res) => res.json(await s.remove(req.user!, uuid.parse(req.params.id))));
