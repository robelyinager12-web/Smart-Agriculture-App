import { api } from "./api";
import type { FertilizerResult } from "@/types";

export const recommendFertilizer = (cropId: string) =>
  api.post("/fertilizer/recommend", { cropId }).then((r) => r.data as FertilizerResult);
