import { api } from "./api";
import type { Consultation, Paged } from "@/types";

export const fetchConsultations = (status?: string) =>
  api.get("/consultations", { params: { limit: 50, ...(status ? { status } : {}) } }).then((r) => r.data as Paged<Consultation>);

export const fetchConsultation = (id: string) => api.get(`/consultations/${id}`).then((r) => r.data as Consultation);

export const createConsultation = (d: { subject: string; message: string; imageUrls: string[]; cropId?: string }) =>
  api.post("/consultations", d).then((r) => r.data as Consultation);

export const sendMessage = (id: string, d: { body: string; imageUrls: string[] }) =>
  api.post(`/consultations/${id}/messages`, d).then((r) => r.data);

export const closeConsultation = (id: string) => api.patch(`/consultations/${id}/close`);
