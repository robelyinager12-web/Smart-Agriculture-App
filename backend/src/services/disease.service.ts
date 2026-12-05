import { Prisma, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { uploadImageBuffer } from "./upload.service";
import { notify } from "./notification.service";

const MIN_CONFIDENCE = 0.8; // top prediction must be at least 80% sure
const MIN_MARGIN = 0.2;     // and lead the second guess by 20 points

const aiResponse = z.object({
  predictions: z.array(z.object({ label: z.string(), confidence: z.number().min(0).max(1) })).min(1),
  treatment: z.string().optional(),
  model_version: z.string().optional(),
});

async function callAi(imageUrl: string) {
  if (!env.AI_SERVICE_URL) throw new ApiError(503, "AI service is not configured");
  let res: Response;
  try {
    res = await fetch(`${env.AI_SERVICE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-AI-Key": env.AI_SERVICE_KEY ?? "" },
      body: JSON.stringify({ image_url: imageUrl }),
      signal: AbortSignal.timeout(60000), // free hosting can need a long cold start
    });
  } catch {
    throw new ApiError(503, "AI service is unreachable. Please try again later.");
  }
  if (res.status === 503) throw new ApiError(503, "Disease detection is not available yet because the AI model is not installed.");
  if (!res.ok) throw new ApiError(502, "AI service error");
  const parsed = aiResponse.safeParse(await res.json());
  if (!parsed.success) throw new ApiError(502, "AI service returned an unexpected response");
  return parsed.data;
}

export async function detect(userId: string, file: Express.Multer.File | undefined, cropId?: string) {
  if (cropId && !(await prisma.crop.findFirst({ where: { id: cropId, farm: { farmerProfile: { userId } } } }))) {
    throw new ApiError(404, "Crop not found");
  }

  const { url } = await uploadImageBuffer(file, "disease");
  const ai = await callAi(url);

  const preds = [...ai.predictions].sort((a, b) => b.confidence - a.confidence);
  const top = preds[0];
  const second = preds[1];
  const isReliable = top.confidence >= MIN_CONFIDENCE && top.confidence - (second?.confidence ?? 0) >= MIN_MARGIN;

  const record = await prisma.diseaseDetection.create({
    data: {
      userId, cropId, imageUrl: url,
      predictedDisease: top.label, confidence: top.confidence,
      alternatives: preds.slice(1, 4) as unknown as Prisma.InputJsonValue,
      treatment: ai.treatment ?? null,
      isReliable, needsExpertReview: !isReliable,
    },
  });

  await notify(userId, "DISEASE_RESULT", "Disease detection result",
    `${top.label} (${Math.round(top.confidence * 100)}%)${isReliable ? "" : " - uncertain, ask an expert"}`,
    { detectionId: record.id });

  return {
    ...record,
    warning: isReliable ? null : {
      en: "This result is uncertain. Please ask an agricultural expert to verify before treating your crop.",
      am: "ይህ ውጤት እርግጠኛ አይደለም። ሰብልዎን ከማከምዎ በፊት የግብርና ባለሙያ ያማክሩ።",
    },
    disclaimer: "AI suggestions are not a diagnosis. Confirm with an agricultural expert.",
  };
}

export async function history(actor: { id: string; role: Role }, userId: string, query: unknown) {
  if (actor.role !== "ADMIN" && actor.id !== userId) throw new ApiError(403, "You can only view your own history");
  const { page, limit, skip, take } = getPaging(query);
  const where = { userId };
  const [items, total] = await prisma.$transaction([
    prisma.diseaseDetection.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
    prisma.diseaseDetection.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}
