import { api } from "./api";
import { tokens } from "./storage";
import type { RegisterInput, User } from "@/types";

export async function login(identifier: string, password: string): Promise<User> {
  const { data } = await api.post("/auth/login", { identifier, password });
  await tokens.set(data.accessToken, data.refreshToken);
  return data.user as User;
}

export async function register(input: RegisterInput): Promise<User> {
  const { data } = await api.post("/auth/register", input);
  await tokens.set(data.accessToken, data.refreshToken);
  return data.user as User;
}

export async function logout(): Promise<void> {
  const { refresh } = await tokens.get();
  try {
    if (refresh) await api.post("/auth/logout", { refreshToken: refresh });
  } catch {
    // Signing out locally must always work, even offline.
  }
  await tokens.clear();
}

export const forgotPassword = (identifier: string) =>
  api.post("/auth/forgot-password", { identifier }).then((r) => r.data);

export const resetPassword = (token: string, newPassword: string) =>
  api.post("/auth/reset-password", { token, newPassword }).then((r) => r.data);

export const fetchProfile = () => api.get("/users/profile").then((r) => r.data as User);
