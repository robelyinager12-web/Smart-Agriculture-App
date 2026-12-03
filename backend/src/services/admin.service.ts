import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { expertQuerySchema, userQuerySchema } from "../validators/admin.validator";
import { notify } from "./notification.service";

const toMap = (rows: any[], key: string) => Object.fromEntries(rows.map((r) => [r[key], r._count._all]));

export async function stats() {
  const since = new Date(Date.now() - 7 * 86400000);
  const [users, orders, consultations, totalProducts, totalDetections, newUsers, pendingExperts] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.consultation.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.product.count(),
    prisma.diseaseDetection.count(),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.expertProfile.count({ where: { isVerified: false } }),
  ]);
  return {
    usersByRole: toMap(users, "role"),
    ordersByStatus: toMap(orders, "status"),
    consultationsByStatus: toMap(consultations, "status"),
    totalProducts, totalDetections,
    newUsersLast7Days: newUsers,
    pendingExpertVerifications: pendingExperts,
    generatedAt: new Date().toISOString(),
  };
}

export async function listUsers(query: unknown) {
  const { page, limit, skip, take } = getPaging(query);
  const f = userQuerySchema.parse(query);
  const where: any = {
    ...(f.role && { role: f.role }),
    ...(f.active && { isActive: f.active === "true" }),
    ...(f.q && {
      OR: [
        { fullName: { contains: f.q, mode: "insensitive" } },
        { email: { contains: f.q, mode: "insensitive" } },
        { phone: { contains: f.q } },
      ],
    }),
  };
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where, orderBy: { createdAt: "desc" }, skip, take,
      select: { id: true, fullName: true, email: true, phone: true, role: true, isActive: true, language: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function setActive(adminId: string, userId: string, isActive: boolean) {
  if (adminId === userId) throw new ApiError(400, "You cannot deactivate your own account");
  const r = await prisma.user.updateMany({ where: { id: userId }, data: { isActive } });
  if (r.count === 0) throw new ApiError(404, "User not found");
  if (!isActive) {
    // Sign the user out everywhere: their refresh tokens stop working.
    await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}

export async function listExperts(query: unknown) {
  const { page, limit, skip, take } = getPaging(query);
  const f = expertQuerySchema.parse(query);
  const where = f.verified ? { isVerified: f.verified === "true" } : {};
  const [items, total] = await prisma.$transaction([
    prisma.expertProfile.findMany({
      where, orderBy: { createdAt: "desc" }, skip, take,
      include: { user: { select: { id: true, fullName: true, email: true, phone: true, isActive: true } } },
    }),
    prisma.expertProfile.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function verifyExpert(userId: string, isVerified: boolean) {
  const r = await prisma.expertProfile.updateMany({ where: { userId }, data: { isVerified } });
  if (r.count === 0) throw new ApiError(404, "Expert not found");
  await notify(userId, "SYSTEM",
    isVerified ? "Your expert account is verified" : "Your expert verification was removed",
    isVerified ? "You can now answer farmers' questions and publish content." : "Please contact the administrator.");
}

export const createCategory = (data: any) => prisma.productCategory.create({ data });

export async function updateCategory(id: string, data: any) {
  const r = await prisma.productCategory.updateMany({ where: { id }, data });
  if (r.count === 0) throw new ApiError(404, "Category not found");
  return prisma.productCategory.findUnique({ where: { id } });
}

export async function deleteCategory(id: string) {
  if (await prisma.product.count({ where: { categoryId: id } })) {
    throw new ApiError(409, "This category still has products. Move or remove them first.");
  }
  const r = await prisma.productCategory.deleteMany({ where: { id } });
  if (r.count === 0) throw new ApiError(404, "Category not found");
}

export async function setProductStatus(id: string, status: "AVAILABLE" | "SOLD_OUT" | "HIDDEN") {
  const r = await prisma.product.updateMany({ where: { id }, data: { status } });
  if (r.count === 0) throw new ApiError(404, "Product not found");
}
