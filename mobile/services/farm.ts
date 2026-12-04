import { api } from "./api";
import type { Farm, Paged } from "@/types";

export const fetchFarms = () =>
  api.get("/farms", { params: { limit: 50 } }).then((r) => r.data as Paged<Farm>);
