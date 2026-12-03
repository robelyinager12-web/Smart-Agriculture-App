import bcrypt from "bcryptjs";
const ROUNDS = 12;
export const hashPassword = (p: string) => bcrypt.hash(p, ROUNDS);
export const comparePassword = (p: string, hash: string) => bcrypt.compare(p, hash);
