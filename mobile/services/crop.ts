import { api } from "./api";
import type { Activity, Crop, Paged } from "@/types";

export interface CropInput {
  farmId: string;
  name: string;
  variety?: string;
  areaHectares?: number;
  plantingDate?: string;
  expectedHarvestDate?: string;
  stage?: string;
  notes?: string;
}

export const fetchCrops = () => api.get("/crops", { params: { limit: 50 } }).then((r) => r.data as Paged<Crop>);
export const fetchCrop = (id: string) => api.get(`/crops/${id}`).then((r) => r.data as Crop);
export const createCrop = (d: CropInput) => api.post("/crops", d).then((r) => r.data as Crop);
export const updateCrop = (id: string, d: { stage?: string; status?: string }) =>
  api.put(`/crops/${id}`, d).then((r) => r.data as Crop);
export const deleteCrop = (id: string) => api.delete(`/crops/${id}`);
export const addActivity = (id: string, d: { type: string; description?: string; activityDate: string }) =>
  api.post(`/crops/${id}/activities`, d).then((r) => r.data as Activity);
