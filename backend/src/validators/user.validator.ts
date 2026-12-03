import { z } from "zod";
export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  language: z.enum(["EN", "AM"]).optional(),
  avatarUrl: z.string().url().optional(),
  pushToken: z.string().max(200).optional(),
  region: z.string().max(100).optional(),
  zone: z.string().max(100).optional(),
  woreda: z.string().max(100).optional(),
  kebele: z.string().max(100).optional(),
  bio: z.string().max(500).optional(),
  businessName: z.string().max(150).optional(),
  address: z.string().max(250).optional(),
  specialization: z.string().max(100).optional(),
  qualifications: z.string().max(500).optional(),
  yearsExperience: z.number().int().min(0).max(70).optional(),
}).strict();
