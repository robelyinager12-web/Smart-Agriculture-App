import { api } from "./api";
import type { ProfileFull } from "@/types";

export const fetchFullProfile = () => api.get("/users/profile").then((r) => r.data as ProfileFull);
export const updateProfile = (d: Record<string, unknown>) => api.put("/users/profile", d).then((r) => r.data as ProfileFull);
