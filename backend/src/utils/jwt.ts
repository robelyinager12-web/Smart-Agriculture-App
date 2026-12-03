import jwt, { SignOptions } from "jsonwebtoken";
import { createHash, randomUUID } from "crypto";
import { Role } from "@prisma/client";
import { env } from "../config/env";

export interface AccessPayload extends jwt.JwtPayload { sub: string; role: Role }

export const signAccess = (p: { sub: string; role: Role }) =>
  jwt.sign(p, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES as SignOptions["expiresIn"] });

export const signRefresh = (sub: string) =>
  jwt.sign({ sub, jti: randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES as SignOptions["expiresIn"],
  });

export const verifyAccess = (t: string) => jwt.verify(t, env.JWT_ACCESS_SECRET) as AccessPayload;
export const verifyRefresh = (t: string) => jwt.verify(t, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
export const decodeExp = (t: string) => (jwt.decode(t) as jwt.JwtPayload).exp! * 1000;
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
