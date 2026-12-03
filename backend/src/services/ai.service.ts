import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";

async function post(path: string, body: unknown, timeoutMs: number) {
  if (!env.AI_SERVICE_URL || !env.AI_SERVICE_KEY) throw new ApiError(503, "AI service is not configured");
  let res: Response;
  try {
    res = await fetch(`${env.AI_SERVICE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-AI-Key": env.AI_SERVICE_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiError(503, "AI service is unreachable. Please try again later.");
  }
  if (res.status === 503) throw new ApiError(503, "This AI feature is not available yet");
  if (res.status === 422) throw new ApiError(400, "Provide at least two of temperature, rainfall, soil pH and elevation");
  if (!res.ok) throw new ApiError(502, "AI service error");
  return res.json();
}

export const chat = (d: { messages: { role: string; content: string }[]; language?: string }) =>
  post("/chat", { messages: d.messages, language: d.language ?? "EN" }, 60000);

export async function recommendCrops(
  userId: string,
  d: { farmId?: string; temperatureC?: number; annualRainfallMm?: number; soilPh?: number; elevationM?: number },
) {
  let soilPh = d.soilPh;
  if (d.farmId) {
    const farm = await prisma.farm.findFirst({ where: { id: d.farmId, farmerProfile: { userId } } });
    if (!farm) throw new ApiError(404, "Farm not found");
    if (soilPh === undefined && farm.soilPh) soilPh = Number(farm.soilPh);
  }
  return post("/recommend-crops", {
    temperature_c: d.temperatureC, annual_rainfall_mm: d.annualRainfallMm, soil_ph: soilPh, elevation_m: d.elevationM,
  }, 30000);
}
