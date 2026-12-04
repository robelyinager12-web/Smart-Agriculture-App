import { z } from "zod";

const base = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  pricePerUnit: z.number().positive().max(100000000),
  unit: z.string().trim().min(1).max(20).default("kg"),
  quantityAvailable: z.number().min(0).max(100000000),
  imageUrls: z.array(z.string().url()).max(5).default([]),
  region: z.string().trim().max(100).optional(),
  status: z.enum(["AVAILABLE", "SOLD_OUT", "HIDDEN"]).optional(),
}).strict();

export const productSchema = base;
export const productUpdateSchema = base.partial();

export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  categoryId: z.string().uuid().optional(),
  region: z.string().trim().max(100).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  mine: z.enum(["true", "false"]).optional(),
  status: z.enum(["AVAILABLE", "SOLD_OUT", "HIDDEN"]).optional(),
});
