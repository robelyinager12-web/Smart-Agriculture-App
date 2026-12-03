import { z } from "zod";

export const priceSchema = z.object({
  commodity: z.string().trim().min(2).max(100),
  market: z.string().trim().min(2).max(100),
  region: z.string().trim().max(100).optional(),
  price: z.number().positive().max(100000000),
  unit: z.string().trim().min(1).max(20).default("quintal"),
  currency: z.string().trim().length(3).default("ETB"),
  priceDate: z.coerce.date().max(new Date(Date.now() + 24 * 3600 * 1000), "Date cannot be in the future"),
  source: z.string().trim().min(2).max(150),
  sourceUrl: z.string().url().optional(),
}).strict();

export const priceUpdateSchema = priceSchema.partial();
