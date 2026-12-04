const ACCESS = "access_token";
const REFRESH = "refresh_token";
const LANG = "language";

export const tokens = {
  async get() {
    return {
      access: localStorage.getItem(ACCESS),
      refresh: localStorage.getItem(REFRESH),
    };
  },
  async set(access: string, refresh: string) {
    localStorage.setItem(ACCESS, access);
    localStorage.setItem(REFRESH, refresh);
  },
  async clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  },
};

export const langStore = {
  async get() {
    return localStorage.getItem(LANG);
  },
  async set(value: string) {
    localStorage.setItem(LANG, value);
  },
};
