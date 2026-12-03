import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

const email = `test_${Date.now()}@example.com`;
const password = "Passw0rdTest";
let access = "", refresh = "";

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe("auth", () => {
  it("registers a farmer", async () => {
    const res = await request(app).post("/api/auth/register").send({ fullName: "Test Farmer", email, password });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("FARMER");
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("rejects duplicate email", async () => {
    const res = await request(app).post("/api/auth/register").send({ fullName: "Dup", email, password });
    expect(res.status).toBe(409);
  });

  it("rejects ADMIN self-registration", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ fullName: "Evil", email: `evil_${Date.now()}@example.com`, password, role: "ADMIN" });
    expect(res.status).toBe(400);
  });

  it("rejects weak password", async () => {
    const res = await request(app).post("/api/auth/register").send({ fullName: "Weak", email: "weak@example.com", password: "123" });
    expect(res.status).toBe(400);
  });

  it("rejects wrong password", async () => {
    const res = await request(app).post("/api/auth/login").send({ identifier: email, password: "wrong-pass1" });
    expect(res.status).toBe(401);
  });

  it("logs in", async () => {
    const res = await request(app).post("/api/auth/login").send({ identifier: email, password });
    expect(res.status).toBe(200);
    access = res.body.accessToken; refresh = res.body.refreshToken;
  });

  it("protects profile route", async () => {
    expect((await request(app).get("/api/users/profile")).status).toBe(401);
    const ok = await request(app).get("/api/users/profile").set("Authorization", `Bearer ${access}`);
    expect(ok.status).toBe(200);
    expect(ok.body.farmerProfile).toBeTruthy();
  });

  it("rotates refresh token and blocks reuse", async () => {
    const r1 = await request(app).post("/api/auth/refresh").send({ refreshToken: refresh });
    expect(r1.status).toBe(200);
    const reuse = await request(app).post("/api/auth/refresh").send({ refreshToken: refresh });
    expect(reuse.status).toBe(401);
  });

  it("resets password via token", async () => {
    const f = await request(app).post("/api/auth/forgot-password").send({ identifier: email });
    const token = f.body.devResetToken;
    expect(token).toBeTruthy();
    const r = await request(app).post("/api/auth/reset-password").send({ token, newPassword: "NewPassw0rd1" });
    expect(r.status).toBe(200);
    const login = await request(app).post("/api/auth/login").send({ identifier: email, password: "NewPassw0rd1" });
    expect(login.status).toBe(200);
  });
});
