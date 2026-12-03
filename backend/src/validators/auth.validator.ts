import { z } from "zod";

// Accepts +2519XXXXXXXX, 2519XXXXXXXX, 09XXXXXXXX, 07XXXXXXXX, 9XXXXXXXX; stores as +251XXXXXXXXX
export const normalizePhone = (p: string) => "+251" + p.replace(/\s|-/g, "").replace(/^(\+?251|0)/, "");
const phoneRegex = /^(\+?251|0)?[79]\d{8}$/;

const password = z.string().min(8, "Password must be at least 8 characters").max(72)
  .regex(/[A-Za-z]/, "Password must contain a letter").regex(/\d/, "Password must contain a number");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z.string().trim().regex(phoneRegex, "Invalid Ethiopian phone number").transform(normalizePhone).optional(),
  password,
  role: z.enum(["FARMER", "BUYER", "EXPERT"]).default("FARMER"), // ADMIN can never self-register
  language: z.enum(["EN", "AM"]).default("EN"),
  specialization: z.string().trim().max(100).optional(),
}).refine((d) => d.email || d.phone, { message: "Email or phone is required", path: ["email"] });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(1),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(10) });
export const forgotSchema = z.object({ identifier: z.string().trim().min(3) });
export const resetSchema = z.object({ token: z.string().min(10), newPassword: password });
