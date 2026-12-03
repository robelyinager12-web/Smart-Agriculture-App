import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";

// Creates the in-app notification and, if the user has an Expo push token, sends a push (best effort).
export async function notify(
  userId: string, type: NotificationType, title: string, body: string, data?: Prisma.InputJsonValue,
) {
  const n = await prisma.notification.create({ data: { userId, type, title, body, data } });
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { pushToken: true } });
  if (u?.pushToken?.startsWith("ExponentPushToken")) {
    fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: u.pushToken, title, body, data, sound: "default" }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  }
  return n;
}

export async function list(userId: string, query: any) {
  const { page, limit, skip, take } = getPaging(query);
  const where = { userId, ...(query.unread === "true" && { isRead: false }) };
  const [items, total, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return { items, unreadCount, meta: pageMeta(page, limit, total) };
}

export async function markRead(userId: string, id: string) {
  const r = await prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
  if (r.count === 0) throw new ApiError(404, "Notification not found");
}

export const markAllRead = (userId: string) =>
  prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
