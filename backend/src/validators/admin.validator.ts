import { z } from "zod";

export const userQuerySchema = z.object({
  role: z.enum(["FARMER", "BUYER", "EXPERT", "ADMIN"]).optional(),
  active: z.enum(["true", "false"]).optional(),
  q: z.string().trim().max(100).optional(),
});
export const expertQuerySchema = z.object({ verified: z.enum(["true", "false"]).optional() });
export const setActiveSchema = z.object({ isActive: z.boolean() }).strict();
export const verifySchema = z.object({ isVerified: z.boolean() }).strict();
export const categorySchema = z.object({
  nameEn: z.string().trim().min(2).max(80),
  nameAm: z.string().trim().max(80).optional(),
}).strict();
export const categoryUpdateSchema = categorySchema.partial();
export const productStatusSchema = z.object({ status: z.enum(["AVAILABLE", "SOLD_OUT", "HIDDEN"]) }).strict();
