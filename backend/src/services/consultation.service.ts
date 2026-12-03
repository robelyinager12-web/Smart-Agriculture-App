import { Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { notify } from "./notification.service";

type Actor = { id: string; role: Role };

const person = { select: { id: true, fullName: true, avatarUrl: true } };
const include = { farmer: person, expert: person, crop: { select: { id: true, name: true } }, _count: { select: { messages: true } } };

// Farmers see their own, experts see their own plus the open unassigned queue, admins see all.
const access = (a: Actor): any =>
  a.role === "ADMIN" ? {}
  : a.role === "FARMER" ? { farmerId: a.id }
  : { OR: [{ expertId: a.id }, { expertId: null, status: "OPEN" }] };

export async function create(farmer: Actor, d: { subject: string; message: string; imageUrls: string[]; cropId?: string }) {
  if (d.cropId && !(await prisma.crop.findFirst({ where: { id: d.cropId, farm: { farmerProfile: { userId: farmer.id } } } }))) {
    throw new ApiError(404, "Crop not found");
  }
  return prisma.consultation.create({
    data: {
      farmerId: farmer.id, subject: d.subject, cropId: d.cropId,
      messages: { create: { senderId: farmer.id, body: d.message, imageUrls: d.imageUrls } },
    },
    include,
  });
}

export async function list(actor: Actor, query: any) {
  const { page, limit, skip, take } = getPaging(query);
  const where = { ...access(actor), ...(["OPEN", "ANSWERED", "CLOSED"].includes(query.status) && { status: query.status }) };
  const [items, total] = await prisma.$transaction([
    prisma.consultation.findMany({ where, include, orderBy: { updatedAt: "desc" }, skip, take }),
    prisma.consultation.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function get(actor: Actor, id: string) {
  const c = await prisma.consultation.findFirst({
    where: { id, ...access(actor) },
    include: { ...include, messages: { orderBy: { createdAt: "asc" }, include: { sender: person } } },
  });
  if (!c) throw new ApiError(404, "Consultation not found");
  return c;
}

export async function addMessage(actor: Actor, id: string, d: { body: string; imageUrls: string[] }) {
  const c = await prisma.consultation.findFirst({ where: { id, ...access(actor) } });
  if (!c) throw new ApiError(404, "Consultation not found");
  if (c.status === "CLOSED") throw new ApiError(409, "This consultation is closed");

  const isExpert = actor.role === "EXPERT";
  let expertId = c.expertId;

  if (isExpert) {
    const profile = await prisma.expertProfile.findUnique({ where: { userId: actor.id } });
    if (!profile?.isVerified) throw new ApiError(403, "Your expert account is awaiting admin verification");
    if (!expertId) {
      // Claim atomically so two experts cannot both take the same question.
      const claimed = await prisma.consultation.updateMany({ where: { id, expertId: null }, data: { expertId: actor.id } });
      if (claimed.count === 0) throw new ApiError(409, "Another expert already took this question");
      expertId = actor.id;
    }
  }

  const message = await prisma.$transaction(async (tx) => {
    const m = await tx.consultationMessage.create({
      data: { consultationId: id, senderId: actor.id, body: d.body, imageUrls: d.imageUrls },
    });
    await tx.consultation.update({ where: { id }, data: { status: isExpert ? "ANSWERED" : "OPEN" } });
    return m;
  });

  const recipient = isExpert ? c.farmerId : expertId;
  if (recipient) {
    await notify(recipient, "EXPERT_RESPONSE",
      isExpert ? "New answer from an expert" : "New message from a farmer",
      c.subject, { consultationId: id });
  }
  return message;
}

export async function close(actor: Actor, id: string) {
  const r = await prisma.consultation.updateMany({ where: { id, farmerId: actor.id }, data: { status: "CLOSED" } });
  if (r.count === 0) throw new ApiError(404, "Consultation not found");
}
