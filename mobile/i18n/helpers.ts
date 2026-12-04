import type { Category, Tip } from "@/types";
import type { Lang, TFn } from "./index";

export function wxLabel(t: TFn, condition?: string, fallback?: string): string {
  if (!condition) return fallback ?? "";
  const key = `wx.${condition}`;
  const v = t(key);
  return v === key ? (fallback ?? condition) : v;
}

export function dayName(t: TFn, isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  return t(`day.${d.getDay()}`);
}

export const tipText = (lang: Lang, tip: Tip) => (lang === "am" ? tip.am : tip.en);

export function unitLabel(t: TFn, unit: string): string {
  const key = `unit.${unit}`;
  const v = t(key);
  return v === key ? unit : v;
}

export const categoryName = (lang: Lang, c?: Category | null): string =>
  !c ? "" : lang === "am" && c.nameAm ? c.nameAm : c.nameEn;
