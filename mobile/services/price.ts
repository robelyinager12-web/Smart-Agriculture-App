import { api } from "./api";
import type { Paged, PriceCompare, PriceHistory, PriceRow } from "@/types";

export const fetchPrices = (commodity: string | undefined, page: number) =>
  api.get("/market-prices", { params: { page, limit: 20, ...(commodity ? { commodity } : {}) } }).then((r) => r.data as Paged<PriceRow>);

export const fetchCompare = (commodity: string) =>
  api.get("/market-prices/compare", { params: { commodity } }).then((r) => r.data as PriceCompare);

export const fetchHistory = (commodity: string, market: string) =>
  api.get("/market-prices/history", { params: { commodity, market } }).then((r) => r.data as PriceHistory);

export const createPrice = (d: {
  commodity: string; market: string; region?: string; price: number; unit: string; currency: string;
  priceDate: string; source: string; sourceUrl?: string;
}) => api.post("/market-prices", d).then((r) => r.data as PriceRow);
