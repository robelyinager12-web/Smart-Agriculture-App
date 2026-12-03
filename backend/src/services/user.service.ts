import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";

const include = { farmerProfile: true, buyerProfile: true, expertProfile: true };
const strip = ({ passwordHash, ...rest }: any) => rest;
const pick = (obj: any, keys: string[]) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include });
  if (!user) throw new ApiError(404, "User not found");
  return strip(user);
}

export async function updateProfile(userId: string, d: any) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(404, "User not found");

  const profileData =
    user.role === "FARMER" ? { farmerProfile: { update: pick(d, ["region", "zone", "woreda", "kebele", "bio"]) } }
    : user.role === "BUYER" ? { buyerProfile: { update: pick(d, ["businessName", "address"]) } }
    : user.role === "EXPERT" ? { expertProfile: { update: pick(d, ["specialization", "qualifications", "yearsExperience", "bio"]) } }
    : {};

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { ...pick(d, ["fullName", "language", "avatarUrl", "pushToken"]), ...profileData },
    include,
  });
  return strip(updated);
}
