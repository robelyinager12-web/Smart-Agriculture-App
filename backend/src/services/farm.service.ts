import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";

async function profileId(userId: string) {
  const p = await prisma.farmerProfile.findUnique({ where: { userId } });
  if (!p) throw new ApiError(403, "Farmer profile not found");
  return p.id;
}

export async function list(userId: string, query: unknown) {
  const pid = await profileId(userId);
  const { page, limit, skip, take } = getPaging(query);
  const where = { farmerProfileId: pid };
  const [items, total] = await prisma.$transaction([
    prisma.farm.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, include: { _count: { select: { crops: true } } } }),
    prisma.farm.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function create(userId: string, data: any) {
  return prisma.farm.create({ data: { ...data, farmerProfileId: await profileId(userId) } });
}

export async function update(userId: string, id: string, data: any) {
  const pid = await profileId(userId);
  const r = await prisma.farm.updateMany({ where: { id, farmerProfileId: pid }, data });
  if (r.count === 0) throw new ApiError(404, "Farm not found");
  return prisma.farm.findUnique({ where: { id } });
}

export async function remove(userId: string, id: string) {
  const pid = await profileId(userId);
  const r = await prisma.farm.deleteMany({ where: { id, farmerProfileId: pid } });
  if (r.count === 0) throw new ApiError(404, "Farm not found");
}
