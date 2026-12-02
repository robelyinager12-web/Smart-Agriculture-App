import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { cropQuerySchema } from "../validators/crop.validator";

const owned = (userId: string) => ({ farm: { farmerProfile: { userId } } });

async function getOwned(userId: string, id: string) {
  const crop = await prisma.crop.findFirst({ where: { id, ...owned(userId) } });
  if (!crop) throw new ApiError(404, "Crop not found");
  return crop;
}

export async function list(userId: string, query: unknown) {
  const { page, limit, skip, take } = getPaging(query);
  const f = cropQuerySchema.parse(query);
  const where = { ...owned(userId), ...(f.farmId && { farmId: f.farmId }), ...(f.status && { status: f.status }) };
  const [items, total] = await prisma.$transaction([
    prisma.crop.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, include: { farm: { select: { id: true, name: true } } } }),
    prisma.crop.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function get(userId: string, id: string) {
  const crop = await prisma.crop.findFirst({
    where: { id, ...owned(userId) },
    include: { farm: true, activities: { orderBy: { activityDate: "desc" }, take: 50 } },
  });
  if (!crop) throw new ApiError(404, "Crop not found");
  return crop;
}

export async function create(userId: string, data: any) {
  const farm = await prisma.farm.findFirst({ where: { id: data.farmId, farmerProfile: { userId } } });
  if (!farm) throw new ApiError(404, "Farm not found");
  return prisma.crop.create({ data });
}

export async function update(userId: string, id: string, data: any) {
  await getOwned(userId, id);
  return prisma.crop.update({ where: { id }, data });
}

export async function remove(userId: string, id: string) {
  await getOwned(userId, id);
  await prisma.crop.delete({ where: { id } });
}

export async function addActivity(userId: string, cropId: string, data: any) {
  await getOwned(userId, cropId);
  return prisma.cropActivity.create({ data: { ...data, cropId } });
}

export async function listActivities(userId: string, cropId: string, query: unknown) {
  await getOwned(userId, cropId);
  const { page, limit, skip, take } = getPaging(query);
  const [items, total] = await prisma.$transaction([
    prisma.cropActivity.findMany({ where: { cropId }, orderBy: { activityDate: "desc" }, skip, take }),
    prisma.cropActivity.count({ where: { cropId } }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}
