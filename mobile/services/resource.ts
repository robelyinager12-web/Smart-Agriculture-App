import { api } from "./api";
import type { Paged, Resource } from "@/types";

export const fetchResources = (params: Record<string, string | number | undefined>) =>
  api.get("/resources", { params }).then((r) => r.data as Paged<Resource>);

export const fetchResource = (id: string) => api.get(`/resources/${id}`).then((r) => r.data as Resource);

export const createResource = (d: {
  type: string; titleEn: string; titleAm?: string; contentEn?: string; contentAm?: string;
  videoUrl?: string; category?: string; isPublished: boolean;
}) => api.post("/resources", d).then((r) => r.data as Resource);
