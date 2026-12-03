import { asyncHandler } from "../utils/asyncHandler";
import * as auth from "../services/auth.service";

export const register = asyncHandler(async (req, res) => res.status(201).json(await auth.register(req.body)));
export const login = asyncHandler(async (req, res) => res.json(await auth.login(req.body.identifier, req.body.password)));
export const refresh = asyncHandler(async (req, res) => res.json(await auth.refresh(req.body.refreshToken)));
export const logout = asyncHandler(async (req, res) => { await auth.logout(req.body.refreshToken); res.status(204).end(); });
export const forgotPassword = asyncHandler(async (req, res) => res.json(await auth.forgotPassword(req.body.identifier)));
export const resetPassword = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body.token, req.body.newPassword);
  res.json({ message: "Password updated. Please log in." });
});
