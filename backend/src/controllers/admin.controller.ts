import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/admin.service";

export const stats = asyncHandler(async (_req, res) => res.json(await s.stats()));
export const listUsers = asyncHandler(async (req, res) => res.json(await s.listUsers(req.query)));
export const setActive = asyncHandler(async (req, res) => {
  await s.setActive(req.user!.id, uuid.parse(req.params.id), req.body.isActive);
  res.json({ message: "User updated" });
});
export const listExperts = asyncHandler(async (req, res) => res.json(await s.listExperts(req.query)));
export const verifyExpert = asyncHandler(async (req, res) => {
  await s.verifyExpert(uuid.parse(req.params.id), req.body.isVerified);
  res.json({ message: "Expert updated" });
});
export const createCategory = asyncHandler(async (req, res) => res.status(201).json(await s.createCategory(req.body)));
export const updateCategory = asyncHandler(async (req, res) =>
  res.json(await s.updateCategory(uuid.parse(req.params.id), req.body)));
export const deleteCategory = asyncHandler(async (req, res) => {
  await s.deleteCategory(uuid.parse(req.params.id));
  res.status(204).end();
});
export const setProductStatus = asyncHandler(async (req, res) => {
  await s.setProductStatus(uuid.parse(req.params.id), req.body.status);
  res.json({ message: "Product updated" });
});
