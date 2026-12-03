import { Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";

type Actor = { id: string; role: Role };
const TYPES = ["ARTICLE", "TUTORIAL", "GUIDE", "VIDEO", "PEST_DISEASE"];
const author = { select: { id: true, fullName: true } };

export async function list(actor: Actor, query: any) {
  const { page, limit, skip, take } = getPaging(query);
  const where: any = {};
  if (query.mine === "true") where.authorId = actor.id;
  else if (!(actor.role === "ADMIN" && query.all === "true")) where.isPublished = true;
  if (TYPES.includes(query.type)) where.type = query.type;
  if (query.category) where.category = { equals: String(query.category), mode: "insensitive" };
  if (query.q) {
    where.OR = [
      { titleEn: { contains: String(query.q), mode: "insensitive" } },
      { titleAm: { contains: String(query.q) } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.educationalResource.findMany({ where, include: { author }, orderBy: { createdAt: "desc" }, skip, take }),
    prisma.educationalResource.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function get(actor: Actor, id: string) {
  const r = await prisma.educationalResource.findUnique({ where: { id }, include: { author } });
  const mayView = r && (r.isPublished || r.authorId === actor.id || actor.role === "ADMIN");
  if (!r || !mayView) throw new ApiError(404, "Resource not found");
  return r;
}

export async function create(actor: Actor, data: any) {
  if (actor.role === "EXPERT") {
    const profile = await prisma.expertProfile.findUnique({ where: { userId: actor.id } });
    if (!profile?.isVerified) throw new ApiError(403, "Your expert account is awaiting admin verification");
  }
  return prisma.educationalResource.create({
    data: { ...data, authorId: actor.id, isPublished: data.isPublished ?? true },
  });
}

async function getEditable(actor: Actor, id: string) {
  const r = await prisma.educationalResource.findUnique({ where: { id } });
  if (!r || (r.authorId !== actor.id && actor.role !== "ADMIN")) throw new ApiError(404, "Resource not found");
}

export async function update(actor: Actor, id: string, data: any) {
  await getEditable(actor, id);
  return prisma.educationalResource.update({ where: { id }, data });
}

export async function remove(actor: Actor, id: string) {
  await getEditable(actor, id);
  await prisma.educationalResource.delete({ where: { id } });
}
