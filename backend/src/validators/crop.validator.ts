import { z } from "zod";

const stage = z.enum(["PLANNED", "SEEDLING", "VEGETATIVE", "FLOWERING", "FRUITING", "MATURITY", "HARVESTED"]);
const status = z.enum(["ACTIVE", "HARVESTED", "FAILED", "ARCHIVED"]);

const base = z.object({
  name: z.string().trim().min(2).max(100),
  variety: z.string().trim().max(100).optional(),
  areaHectares: z.number().positive().max(100000).optional(),
  plantingDate: z.coerce.date().optional(),
  expectedHarvestDate: z.coerce.date().optional(),
  stage: stage.optional(),
  status: status.optional(),
  notes: z.string().trim().max(1000).optional(),
}).strict();

const datesOk = (d: { plantingDate?: Date; expectedHarvestDate?: Date }) =>
  !d.plantingDate || !d.expectedHarvestDate || d.expectedHarvestDate >= d.plantingDate;
const datesMsg = { message: "Harvest date must be after planting date", path: ["expectedHarvestDate"] };

export const cropSchema = base.extend({ farmId: z.string().uuid() }).refine(datesOk, datesMsg);
export const cropUpdateSchema = base.partial().refine(datesOk, datesMsg);

export const activitySchema = z.object({
  type: z.enum(["PLANTING", "IRRIGATION", "FERTILIZING", "WEEDING", "PEST_CONTROL", "PRUNING", "HARVESTING", "OTHER"]),
  description: z.string().trim().max(500).optional(),
  activityDate: z.coerce.date(),
}).strict();

export const cropQuerySchema = z.object({
  farmId: z.string().uuid().optional(),
  status: status.optional(),
});
