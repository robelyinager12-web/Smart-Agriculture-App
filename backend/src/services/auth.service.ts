import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { Role, User } from "@prisma/client";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";
import { comparePassword, hashPassword } from "../utils/password";
import { decodeExp, sha256, signAccess, signRefresh, verifyRefresh } from "../utils/jwt";
import { normalizePhone } from "../validators/auth.validator";

const DUMMY_HASH = bcrypt.hashSync("timing-attack-dummy", 12);

export const publicUser = (u: User) => ({
  id: u.id, email: u.email, phone: u.phone, fullName: u.fullName,
  role: u.role, language: u.language, avatarUrl: u.avatarUrl,
});

async function issueTokens(user: { id: string; role: Role }) {
  const accessToken = signAccess({ sub: user.id, role: user.role });
  const refreshToken = signRefresh(user.id);
  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: sha256(refreshToken), expiresAt: new Date(decodeExp(refreshToken)) },
  });
  return { accessToken, refreshToken };
}

const findByIdentifier = (identifier: string) => {
  const isEmail = identifier.includes("@");
  return prisma.user.findUnique({
    where: isEmail ? { email: identifier.toLowerCase() } : { phone: normalizePhone(identifier) },
  });
};

export async function register(input: {
  fullName: string; email?: string; phone?: string; password: string;
  role: "FARMER" | "BUYER" | "EXPERT"; language: "EN" | "AM"; specialization?: string;
}) {
  const or = [input.email ? { email: input.email } : undefined, input.phone ? { phone: input.phone } : undefined]
    .filter(Boolean) as { email?: string; phone?: string }[];
  if (await prisma.user.findFirst({ where: { OR: or } })) {
    throw new ApiError(409, "An account with this email or phone already exists");
  }

  const user = await prisma.user.create({
    data: {
      fullName: input.fullName, email: input.email, phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: input.role, language: input.language,
      ...(input.role === "FARMER" && { farmerProfile: { create: {} } }),
      ...(input.role === "BUYER" && { buyerProfile: { create: {} } }),
      ...(input.role === "EXPERT" && {
        expertProfile: { create: { specialization: input.specialization ?? "General agriculture" } },
      }),
    },
  });
  return { user: publicUser(user), ...(await issueTokens(user)) };
}

export async function login(identifier: string, password: string) {
  const user = await findByIdentifier(identifier);
  const ok = await comparePassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, "Invalid credentials");
  if (!user.isActive) throw new ApiError(403, "Account is deactivated");
  return { user: publicUser(user), ...(await issueTokens(user)) };
}

export async function refresh(token: string) {
  let payload;
  try { payload = verifyRefresh(token); } catch { throw new ApiError(401, "Invalid refresh token"); }

  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!stored || stored.expiresAt < new Date()) throw new ApiError(401, "Invalid refresh token");

  if (stored.revokedAt) {
    // A rotated token was reused: assume theft and revoke every session of this user.
    await prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    throw new ApiError(401, "Refresh token reuse detected. Please log in again");
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub! } });
  if (!user || !user.isActive) throw new ApiError(401, "Account unavailable");

  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  return issueTokens(user);
}

export async function logout(token: string) {
  await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(token), revokedAt: null }, data: { revokedAt: new Date() } });
}

export async function forgotPassword(identifier: string) {
  const user = await findByIdentifier(identifier);
  const generic = { message: "If the account exists, a reset code has been sent" };
  if (!user) return generic;

  const token = randomBytes(32).toString("hex");
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });

  // TODO: deliver `token` by email or SMS provider. Not connected yet.
  if (env.NODE_ENV !== "production") {
    console.log(`[DEV] password reset token for ${identifier}: ${token}`);
    return { ...generic, devResetToken: token };
  }
  return generic;
}

export async function resetPassword(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) throw new ApiError(400, "Invalid or expired reset token");

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(newPassword) } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.refreshToken.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
}
