import { z } from "zod";

export const farmSchema = z.object({
  name: z.string().trim().min(2).max(100),
  region: z.string().trim().max(100).optional(),
  zone: z.string().trim().max(100).optional(),
  woreda: z.string().trim().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  sizeHectares: z.number().positive().max(100000).optional(),
  soilType: z.string().trim().max(50).optional(),
  soilPh: z.number().min(0).max(14).optional(),
  irrigationType: z.string().trim().max(50).optional(),
}).strict();

export const farmUpdateSchema = farmSchema.partial();
