import { z } from "zod";

export const orderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().positive().max(100000000),
  })).min(1).max(20),
  deliveryAddress: z.string().trim().max(250).optional(),
  note: z.string().trim().max(500).optional(),
}).strict();

export const orderStatusSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "COMPLETED", "CANCELLED"]),
}).strict();

export const orderQuerySchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "REJECTED", "COMPLETED", "CANCELLED"]).optional(),
});
