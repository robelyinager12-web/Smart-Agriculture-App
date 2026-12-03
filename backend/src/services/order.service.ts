import { OrderStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { orderQuerySchema } from "../validators/order.validator";

type Actor = { id: string; role: Role };

const include = {
  items: { include: { product: { select: { id: true, name: true, unit: true, imageUrls: true } } } },
  buyer: { select: { id: true, fullName: true, phone: true } },
  seller: { select: { id: true, fullName: true, phone: true } },
};

const access = (actor: Actor): any =>
  actor.role === "ADMIN" ? {} : { OR: [{ buyerId: actor.id }, { sellerId: actor.id }] };

export async function create(buyer: Actor, data: { items: { productId: string; quantity: number }[]; deliveryAddress?: string; note?: string }) {
  const ids = data.items.map((i) => i.productId);
  if (new Set(ids).size !== ids.length) throw new ApiError(400, "Duplicate products in order");

  const products = await prisma.product.findMany({ where: { id: { in: ids } } });
  if (products.length !== ids.length) throw new ApiError(404, "One or more products not found");
  if (new Set(products.map((p) => p.sellerId)).size > 1) {
    throw new ApiError(400, "All items in one order must be from the same seller");
  }

  let total = new Prisma.Decimal(0);
  const items = data.items.map((i) => {
    const p = products.find((x) => x.id === i.productId)!;
    if (p.sellerId === buyer.id) throw new ApiError(400, "You cannot buy your own product");
    if (p.status !== "AVAILABLE") throw new ApiError(409, `${p.name} is not available`);
    if (new Prisma.Decimal(i.quantity).gt(p.quantityAvailable)) throw new ApiError(409, `Not enough stock for ${p.name}`);
    total = total.add(new Prisma.Decimal(p.pricePerUnit).mul(i.quantity));
    return { productId: p.id, quantity: i.quantity, unitPrice: p.pricePerUnit };
  });

  const sellerId = products[0].sellerId;
  const order = await prisma.order.create({
    data: {
      buyerId: buyer.id, sellerId, totalAmount: total,
      deliveryAddress: data.deliveryAddress, note: data.note,
      items: { create: items },
    },
    include,
  });

  await prisma.notification.create({
    data: {
      userId: sellerId, type: "PURCHASE_REQUEST",
      title: "New purchase request", body: `${order.buyer.fullName} sent a purchase request`,
      data: { orderId: order.id },
    },
  });
  return order;
}

export async function list(actor: Actor, query: unknown) {
  const { page, limit, skip, take } = getPaging(query);
  const f = orderQuerySchema.parse(query);
  const where = { ...access(actor), ...(f.status && { status: f.status }) };
  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({ where, include, orderBy: { createdAt: "desc" }, skip, take }),
    prisma.order.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}

export async function get(actor: Actor, id: string) {
  const order = await prisma.order.findFirst({ where: { id, ...access(actor) }, include });
  if (!order) throw new ApiError(404, "Order not found");
  return order;
}

const SELLER_TRANSITIONS: Record<string, OrderStatus[]> = {
  PENDING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["COMPLETED"],
};

export async function updateStatus(actor: Actor, id: string, next: OrderStatus) {
  const order = await prisma.order.findFirst({ where: { id, OR: [{ buyerId: actor.id }, { sellerId: actor.id }] }, include: { items: true } });
  if (!order) throw new ApiError(404, "Order not found");

  const isSeller = order.sellerId === actor.id;
  if (isSeller) {
    if (!(SELLER_TRANSITIONS[order.status] ?? []).includes(next)) {
      throw new ApiError(409, `Cannot change order from ${order.status} to ${next}`);
    }
  } else if (!(next === "CANCELLED" && order.status === "PENDING")) {
    throw new ApiError(403, "Buyers can only cancel pending orders");
  }

  await prisma.$transaction(async (tx) => {
    if (next === "ACCEPTED") {
      for (const it of order.items) {
        const r = await tx.product.updateMany({
          where: { id: it.productId, quantityAvailable: { gte: it.quantity } },
          data: { quantityAvailable: { decrement: it.quantity } },
        });
        if (r.count === 0) throw new ApiError(409, "Insufficient stock to accept this order");
      }
      await tx.product.updateMany({
        where: { id: { in: order.items.map((i) => i.productId) }, quantityAvailable: 0 },
        data: { status: "SOLD_OUT" },
      });
    }
    await tx.order.update({ where: { id }, data: { status: next } });
    await tx.notification.create({
      data: {
        userId: isSeller ? order.buyerId : order.sellerId,
        type: "PURCHASE_REQUEST",
        title: "Order update", body: `Order status changed to ${next}`,
        data: { orderId: id, status: next },
      },
    });
  });

  return get(actor, id);
}
