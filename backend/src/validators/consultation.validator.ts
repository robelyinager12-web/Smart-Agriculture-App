import { z } from "zod";

export const consultationSchema = z.object({
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(1).max(2000),
  imageUrls: z.array(z.string().url()).max(5).default([]),
  cropId: z.string().uuid().optional(),
}).strict();

export const messageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  imageUrls: z.array(z.string().url()).max(5).default([]),
}).strict();
