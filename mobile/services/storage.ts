import * as SecureStore from "expo-secure-store";

const ACCESS = "access_token";
const REFRESH = "refresh_token";
const LANG = "language";

export const tokens = {
  async get() {
    return {
      access: await SecureStore.getItemAsync(ACCESS),
      refresh: await SecureStore.getItemAsync(REFRESH),
    };
  },
  async set(access: string, refresh: string) {
    await SecureStore.setItemAsync(ACCESS, access);
    await SecureStore.setItemAsync(REFRESH, refresh);
  },
  async clear() {
    await SecureStore.deleteItemAsync(ACCESS);
    await SecureStore.deleteItemAsync(REFRESH);
  },
};

export const langStore = {
  get: () => SecureStore.getItemAsync(LANG),
  set: (v: string) => SecureStore.setItemAsync(LANG, v),
};

// Per-device choice: "on", "off", or null when the user was never asked.
export const pushPref = {
  get: () => SecureStore.getItemAsync("push_pref"),
  set: (v: "on" | "off") => SecureStore.setItemAsync("push_pref", v),
};
