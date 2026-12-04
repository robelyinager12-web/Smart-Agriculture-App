import { Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { productQuerySchema } from "../validators/product.validator";

type Actor = { id: string; role: Role };

const sellerSelect = { id: true, fullName: true, phone: true, email: true, avatarUrl: true };

export const categories = () => prisma.productCategory.findMany({ orderBy: { nameEn: "asc" } });

export async function list(actor: Actor, query: unknown) {
  const { page, limit, skip, take } = getPaging(query);
  const f = productQuerySchema.parse(query);
  const where: any = f.mine === "true" ? { sellerId: actor.id } : { status: "AVAILABLE" };
  if (f.status && f.mine === "true") where.status = f.status;
  if (f.q) where.name = { contains: f.q, mode: "insensitive" };
  if (f.categoryId) where.categoryId = f.categoryId;
  if (f.region) where.region = { contains: f.region, mode: "insensitive" };
  if (f.minPrice !== undefined || f.maxPrice !== undefined) {
    where.pricePerUnit = {
      ...(f.minPrice !== undefined && { gte: f.minPrice }),
      ...(f.maxPrice !== undefined && { lte: f.maxPrice }),
    };
  }
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where, orderBy: { createdAt: "desc" }, skip, take,
      include: { category: true, seller: { select: { id: true, fullName: true } } },
    }),
    prisma.product.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function get(actor: Actor, id: string) {
  const p = await prisma.product.findUnique({ where: { id }, include: { category: true, seller: { select: sellerSelect } } });
  const canSeeHidden = p && (p.sellerId === actor.id || actor.role === "ADMIN");
  if (!p || (p.status === "HIDDEN" && !canSeeHidden)) throw new ApiError(404, "Product not found");
  return p;
}

export async function create(actor: Actor, data: any) {
  if (!(await prisma.productCategory.findUnique({ where: { id: data.categoryId } }))) {
    throw new ApiError(404, "Category not found");
  }
  return prisma.product.create({ data: { ...data, sellerId: actor.id }, include: { category: true } });
}

async function getEditable(actor: Actor, id: string) {
  const p = await prisma.product.findUnique({ where: { id } });
  if (!p || (p.sellerId !== actor.id && actor.role !== "ADMIN")) throw new ApiError(404, "Product not found");
  return p;
}

export async function update(actor: Actor, id: string, data: any) {
  await getEditable(actor, id);
  if (data.categoryId && !(await prisma.productCategory.findUnique({ where: { id: data.categoryId } }))) {
    throw new ApiError(404, "Category not found");
  }
  return prisma.product.update({ where: { id }, data, include: { category: true } });
}

export async function remove(actor: Actor, id: string) {
  await getEditable(actor, id);
  // Products referenced by past orders are hidden instead of deleted, to keep order history intact.
  if (await prisma.orderItem.count({ where: { productId: id } })) {
    await prisma.product.update({ where: { id }, data: { status: "HIDDEN" } });
    return { hidden: true };
  }
  await prisma.product.delete({ where: { id } });
  return { hidden: false };
}
