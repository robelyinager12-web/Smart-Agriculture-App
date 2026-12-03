import { z } from "zod";

export const chatSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
  })).min(1).max(10),
  language: z.enum(["EN", "AM"]).optional(),
}).strict().refine((d) => d.messages[d.messages.length - 1].role === "user", {
  message: "The last message must be from the user", path: ["messages"],
});

export const cropRecommendSchema = z.object({
  farmId: z.string().uuid().optional(),
  temperatureC: z.number().min(-10).max(50).optional(),
  annualRainfallMm: z.number().min(0).max(6000).optional(),
  soilPh: z.number().min(3).max(10).optional(),
  elevationM: z.number().min(-200).max(5000).optional(),
}).strict();
