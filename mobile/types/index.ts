export type Role = "FARMER" | "BUYER" | "EXPERT" | "ADMIN";

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  role: Role;
  language: "EN" | "AM";
  avatarUrl: string | null;
}

export interface RegisterInput {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
  role: "FARMER" | "BUYER" | "EXPERT";
  language: "EN" | "AM";
}
