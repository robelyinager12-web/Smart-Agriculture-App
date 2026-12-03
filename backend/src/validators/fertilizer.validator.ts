import { z } from "zod";
export const recommendSchema = z.object({ cropId: z.string().uuid() }).strict();
