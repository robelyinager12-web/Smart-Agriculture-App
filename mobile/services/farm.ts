import { api } from "./api";
import type { FarmFull, Paged } from "@/types";

export interface FarmInput {
  name: string;
  region?: string;
  zone?: string;
  woreda?: string;
  latitude?: number;
  longitude?: number;
  sizeHectares?: number;
  soilType?: string;
  soilPh?: number;
  irrigationType?: string;
}

export const fetchFarms = () =>
  api.get("/farms", { params: { limit: 50 } }).then((r) => r.data as Paged<FarmFull>);

export const createFarm = (d: FarmInput) => api.post("/farms", d).then((r) => r.data as FarmFull);
export const updateFarm = (id: string, d: Partial<FarmInput>) => api.put(`/farms/${id}`, d).then((r) => r.data as FarmFull);
export const deleteFarm = (id: string) => api.delete(`/farms/${id}`);
