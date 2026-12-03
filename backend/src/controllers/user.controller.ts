import { asyncHandler } from "../utils/asyncHandler";
import * as users from "../services/user.service";
export const getProfile = asyncHandler(async (req, res) => res.json(await users.getProfile(req.user!.id)));
export const updateProfile = asyncHandler(async (req, res) => res.json(await users.updateProfile(req.user!.id, req.body)));
