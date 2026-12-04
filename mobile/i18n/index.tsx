import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { langStore } from "@/services/storage";
import { en as enBase } from "./en";
import { am as amBase } from "./am";
import { enMore } from "./en.more";
import { amMore } from "./am.more";
import { enFarm } from "./en.farm";
import { amFarm } from "./am.farm";
import { enMarket } from "./en.market";
import { amMarket } from "./am.market";

export type Lang = "en" | "am";
export type TFn = (key: string) => string;

const en = { ...enBase, ...enMore, ...enFarm, ...enMarket };
const am = { ...amBase, ...amMore, ...amFarm, ...amMarket };
const dict: Record<Lang, Record<string, string>> = { en, am };

interface I18nValue {
  lang: Lang;
  setLanguage: (l: Lang) => void;
  t: TFn;
}

const Ctx = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    langStore.get().then((v) => {
      if (v === "en" || v === "am") setLang(v);
    }).catch(() => {});
  }, []);

  const setLanguage = useCallback((l: Lang) => {
    setLang(l);
    langStore.set(l).catch(() => {});
  }, []);

  const t = useCallback<TFn>((key) => dict[lang][key] ?? en[key] ?? key, [lang]);
  const value = useMemo(() => ({ lang, setLanguage, t }), [lang, setLanguage, t]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
