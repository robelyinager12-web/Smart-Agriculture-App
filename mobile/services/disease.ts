import { api } from "./api";
import { imageForm } from "./upload";
import type { DiseaseResult, Paged } from "@/types";

// The AI service may need up to a minute to wake up on free hosting.
export async function detectDisease(uri: string, mimeType?: string | null, cropId?: string) {
  const form = await imageForm(uri, mimeType);
  if (cropId) form.append("cropId", cropId);
  const { data } = await api.post("/disease/detect", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 150000,
  });
  return data as DiseaseResult;
}

export const fetchDiseaseHistory = (userId: string, page: number) =>
  api.get(`/disease/history/${userId}`, { params: { page, limit: 10 } }).then((r) => r.data as Paged<DiseaseResult>);
