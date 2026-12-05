import { api } from "./api";
import type { CropAdvice } from "@/types";

export interface ChatMessage { role: "user" | "assistant"; content: string }

export const sendChat = (messages: ChatMessage[], language: "EN" | "AM") =>
  api.post("/ai/chat", { messages, language }, { timeout: 90000 }).then((r) => r.data as { reply: string; disclaimer: string });

export const adviseCrops = (d: {
  farmId?: string; temperatureC?: number; annualRainfallMm?: number; soilPh?: number; elevationM?: number;
}) => api.post("/ai/recommend-crops", d, { timeout: 60000 }).then((r) => r.data as CropAdvice);
