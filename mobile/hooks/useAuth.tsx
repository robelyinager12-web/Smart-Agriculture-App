import axios from "axios";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as authApi from "@/services/auth";
import { setSessionExpiredHandler } from "@/services/api";
import { clearServerPushToken } from "@/services/push";
import { tokens } from "@/services/storage";
import { useI18n } from "@/i18n";
import type { RegisterInput, User } from "@/types";

type Status = "loading" | "signedIn" | "signedOut";

interface AuthValue {
  user: User | null;
  status: Status;
  signIn: (identifier: string, password: string) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setLanguage } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus("signedOut");
    });
  }, []);

  useEffect(() => {
    (async () => {
      const { access } = await tokens.get();
      if (!access) return setStatus("signedOut");
      try {
        const u = await authApi.fetchProfile();
        setUser(u);
        setLanguage(u.language === "AM" ? "am" : "en");
        setStatus("signedIn");
      } catch (e) {
        // Offline at startup: keep the session, the profile loads later.
        if (axios.isAxiosError(e) && !e.response) setStatus("signedIn");
        else setStatus("signedOut");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      status,
      signIn: async (identifier, password) => {
        const u = await authApi.login(identifier, password);
        setUser(u);
        setLanguage(u.language === "AM" ? "am" : "en");
        setStatus("signedIn");
      },
      signUp: async (input) => {
        const u = await authApi.register(input);
        setUser(u);
        setStatus("signedIn");
      },
      signOut: async () => {
        // Stop this phone from receiving the account's pushes before the tokens are removed.
        await clearServerPushToken();
        await authApi.logout();
        setUser(null);
        setStatus("signedOut");
      },
      refreshUser: async () => {
        const u = await authApi.fetchProfile();
        setUser(u);
      },
    }),
    [user, status, setLanguage],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
