import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { API_URL } from "@/constants/config";
import type { TFn } from "@/i18n";
import { tokens } from "./storage";

export const api = axios.create({ baseURL: API_URL, timeout: 30000 });

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn;
};

api.interceptors.request.use(async (config) => {
  const { access } = await tokens.get();
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

type Refresh = { ok: true; access: string } | { ok: false; invalid: boolean };
let refreshing: Promise<Refresh> | null = null;

async function refreshTokens(): Promise<Refresh> {
  const { refresh } = await tokens.get();
  if (!refresh) return { ok: false, invalid: true };
  try {
    const r = await axios.post(`${API_URL}/auth/refresh`, { refreshToken: refresh }, { timeout: 30000 });
    await tokens.set(r.data.accessToken, r.data.refreshToken);
    return { ok: true, access: r.data.accessToken };
  } catch (e) {
    // Only a real 401 from the server means the session is over. Network errors keep the session.
    const status = axios.isAxiosError(e) ? e.response?.status : undefined;
    return { ok: false, invalid: status === 401 || status === 403 };
  }
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isAuthCall = original?.url?.startsWith("/auth/");

    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing ??= refreshTokens().finally(() => {
        refreshing = null;
      });
      const result = await refreshing;
      if (result.ok) {
        original.headers.Authorization = `Bearer ${result.access}`;
        return api(original);
      }
      if (result.invalid) {
        await tokens.clear();
        onSessionExpired?.();
      }
    }
    return Promise.reject(error);
  },
);

// Turns any error into a message the user can read. Server messages are in English for now.
export function errorMessage(e: unknown, t: TFn): string {
  if (axios.isAxiosError(e)) {
    if (!e.response) return t("errors.network");
    const d = e.response.data as { message?: string; errors?: { message: string }[] } | undefined;
    if (d?.errors?.[0]?.message) return d.errors[0].message;
    if (typeof d?.message === "string") return d.message;
  }
  return t("errors.generic");
}
