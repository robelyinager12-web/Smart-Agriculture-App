import { z } from "zod";

const base = z.object({
  type: z.enum(["ARTICLE", "TUTORIAL", "GUIDE", "VIDEO", "PEST_DISEASE"]),
  titleEn: z.string().trim().min(3).max(200),
  titleAm: z.string().trim().max(200).optional(),
  contentEn: z.string().trim().max(20000).optional(),
  contentAm: z.string().trim().max(20000).optional(),
  videoUrl: z.string().url().optional(),
  imageUrl: z.string().url().optional(),
  category: z.string().trim().max(80).optional(),
  isPublished: z.boolean().optional(),
}).strict();

export const resourceSchema = base.refine((d) => d.contentEn || d.contentAm || d.videoUrl, {
  message: "Provide content or a video URL", path: ["contentEn"],
});
export const resourceUpdateSchema = base.partial();
