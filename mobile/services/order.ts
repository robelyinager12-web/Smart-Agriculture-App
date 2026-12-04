import { api } from "./api";
import type { Order, Paged } from "@/types";

export const createOrder = (d: {
  items: { productId: string; quantity: number }[];
  deliveryAddress?: string;
  note?: string;
}) => api.post("/orders", d).then((r) => r.data as Order);

export const fetchOrders = (status?: string) =>
  api.get("/orders", { params: { limit: 50, ...(status ? { status } : {}) } }).then((r) => r.data as Paged<Order>);

export const setOrderStatus = (id: string, status: string) =>
  api.patch(`/orders/${id}/status`, { status }).then((r) => r.data as Order);
