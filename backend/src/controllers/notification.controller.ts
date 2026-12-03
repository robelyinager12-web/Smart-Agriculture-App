import { asyncHandler } from "../utils/asyncHandler";
import { uuid } from "../utils/pagination";
import * as s from "../services/notification.service";

export const list = asyncHandler(async (req, res) => res.json(await s.list(req.user!.id, req.query)));
export const markRead = asyncHandler(async (req, res) => {
  await s.markRead(req.user!.id, uuid.parse(req.params.id));
  res.json({ message: "Marked as read" });
});
export const markAllRead = asyncHandler(async (req, res) => {
  const r = await s.markAllRead(req.user!.id);
  res.json({ updated: r.count });
});
