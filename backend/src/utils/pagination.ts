import { z } from "zod";

const schema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export function getPaging(query: unknown) {
  const { page, limit } = schema.parse(query);
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export const pageMeta = (page: number, limit: number, total: number) => ({
  page, limit, total, totalPages: Math.ceil(total / limit),
});

export const uuid = z.string().uuid("Invalid id");
