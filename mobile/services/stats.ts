import { api } from "./api";
import type { Role } from "@/types";

const count = (path: string, params: Record<string, string> = {}) =>
  api.get(path, { params: { ...params, limit: 1 } }).then((r) => r.data.meta.total as number);

export interface Stat {
  label: string;
  value: number;
  icon: "leaf" | "storefront" | "time" | "help-circle" | "receipt";
}

export async function fetchStats(role: Role): Promise<Stat[]> {
  if (role === "FARMER") {
    const [crops, products, pending] = await Promise.all([
      count("/crops"),
      count("/products", { mine: "true", status: "AVAILABLE" }),
      count("/orders", { status: "PENDING" }),
    ]);
    return [
      { label: "stats.crops", value: crops, icon: "leaf" },
      { label: "stats.activeProducts", value: products, icon: "storefront" },
      { label: "stats.pendingRequests", value: pending, icon: "time" },
    ];
  }
  if (role === "BUYER") {
    const pending = await count("/orders", { status: "PENDING" });
    return [{ label: "stats.myOrders", value: pending, icon: "receipt" }];
  }
  if (role === "EXPERT") {
    const open = await count("/consultations", { status: "OPEN" });
    return [{ label: "stats.openQuestions", value: open, icon: "help-circle" }];
  }
  return [];
}
