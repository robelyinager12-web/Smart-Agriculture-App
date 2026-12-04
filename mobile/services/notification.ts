import { api } from "./api";
import type { AppNotification, Paged } from "@/types";

export type NotificationPage = Paged<AppNotification> & { unreadCount: number };

export const fetchNotifications = (limit = 20) =>
  api.get("/notifications", { params: { limit } }).then((r) => r.data as NotificationPage);

export const markRead = (id: string) => api.put(`/notifications/${id}/read`).then((r) => r.data);
export const markAllRead = () => api.put("/notifications/read-all").then((r) => r.data);
