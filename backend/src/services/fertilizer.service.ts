import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";
import { APPLICATION_RATE, SAFETY_NOTES, familyOf, soilNotes, stepFor } from "../utils/fertilizerGuidance";

export async function recommend(userId: string, cropId: string) {
  const crop = await prisma.crop.findFirst({
    where: { id: cropId, farm: { farmerProfile: { userId } } },
    include: { farm: true },
  });
  if (!crop) throw new ApiError(404, "Crop not found");

  const family = familyOf(crop.name);
  const step = stepFor(family, crop.stage);
  const notes = soilNotes(crop.farm.soilType, crop.farm.soilPh ? Number(crop.farm.soilPh) : null);

  const saved = await prisma.fertilizerRecommendation.create({
    data: {
      cropId, stage: crop.stage,
      fertilizerType: step.fertilizerType,
      applicationRate: APPLICATION_RATE,
      guidance: [step.guidance, ...notes].join(" "),
      safetyNotes: SAFETY_NOTES,
    },
  });

  return {
    ...saved,
    cropName: crop.name,
    cropGroup: family,
    soilNotes: notes,
    isGeneralGuidance: true,
    disclaimer: "General guidance only. Confirm with a soil test or your local agriculture office.",
  };
}

export async function history(userId: string, query: any) {
  const { page, limit, skip, take } = getPaging(query);
  const where = {
    crop: { farm: { farmerProfile: { userId } } },
    ...(typeof query.cropId === "string" && query.cropId && { cropId: query.cropId }),
  };
  const [items, total] = await prisma.$transaction([
    prisma.fertilizerRecommendation.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, include: { crop: { select: { id: true, name: true } } } }),
    prisma.fertilizerRecommendation.count({ where }),
  ]);
  return { items, meta: pageMeta(page, limit, total) };
}
