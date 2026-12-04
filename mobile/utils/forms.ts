import { z } from "zod";

// Optional number typed as text: empty is allowed, otherwise it must be a number in range.
export const optNum = (msg: string, min: number, max: number) =>
  z.string().trim().refine((v) => v === "" || (Number.isFinite(Number(v.replace(",", "."))) && Number(v.replace(",", ".")) >= min && Number(v.replace(",", ".")) <= max), msg);

export const optDate = (msg: string) =>
  z.string().trim().refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), msg);

export const num = (v: string): number | undefined => (v.trim() === "" ? undefined : Number(v.trim().replace(",", ".")));
export const str = (v: string): string | undefined => (v.trim() === "" ? undefined : v.trim());
export const today = () => new Date().toISOString().slice(0, 10);
export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10) : "—");
