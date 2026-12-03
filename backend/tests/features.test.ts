import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";
import { hashPassword } from "../src/utils/password";

const stamp = Date.now();
const mk = (n: string, role: string) => ({ fullName: n, email: `${n}_${stamp}@example.com`, password: "Passw0rd123", role });
const users = { afarmerA: mk("afarmerA", "FARMER"), afarmerB: mk("afarmerB", "FARMER"), aexpert: mk("aexpert", "EXPERT") };
const adminEmail = `aadmin_${stamp}@example.com`;
const title = `Test teff guide ${stamp}`;
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};
const as = (n: string) => ({ Authorization: `Bearer ${tokens[n]}` });
let cropId = "";

beforeAll(async () => {
  for (const u of Object.values(users)) {
    const r = await request(app).post("/api/auth/register").send(u);
    expect(r.status).toBe(201);
    tokens[u.fullName] = r.body.accessToken;
    ids[u.fullName] = r.body.user.id;
  }
  await prisma.user.create({
    data: { email: adminEmail, fullName: "aadmin", role: "ADMIN", passwordHash: await hashPassword("Passw0rd123") },
  });
  const l = await request(app).post("/api/auth/login").send({ identifier: adminEmail, password: "Passw0rd123" });
  tokens.aadmin = l.body.accessToken;
});

afterAll(async () => {
  await prisma.educationalResource.deleteMany({ where: { titleEn: title } });
  await prisma.user.deleteMany({ where: { email: { in: [...Object.values(users).map((u) => u.email), adminEmail] } } });
  await prisma.$disconnect();
});

describe("admin", () => {
  it("blocks non-admins and shows stats to admins", async () => {
    expect((await request(app).get("/api/admin/stats").set(as("afarmerA"))).status).toBe(403);
    const s = await request(app).get("/api/admin/stats").set(as("aadmin"));
    expect(s.status).toBe(200);
    expect(s.body.usersByRole).toBeTruthy();
  });

  it("deactivated users cannot log in", async () => {
    const r = await request(app).patch(`/api/admin/users/${ids.afarmerB}/active`).set(as("aadmin")).send({ isActive: false });
    expect(r.status).toBe(200);
    const login = await request(app).post("/api/auth/login").send({ identifier: users.afarmerB.email, password: "Passw0rd123" });
    expect(login.status).toBe(403);
  });
});

describe("resources", () => {
  it("unverified expert is blocked, verified expert publishes, farmer cannot publish", async () => {
    const body = { type: "GUIDE", titleEn: title, contentEn: "Plant teff in rows." };
    expect((await request(app).post("/api/resources").set(as("aexpert")).send(body)).status).toBe(403);

    const v = await request(app).patch(`/api/admin/experts/${ids.aexpert}/verify`).set(as("aadmin")).send({ isVerified: true });
    expect(v.status).toBe(200);
    expect((await request(app).post("/api/resources").set(as("aexpert")).send(body)).status).toBe(201);

    expect((await request(app).post("/api/resources").set(as("afarmerA")).send(body)).status).toBe(403);
    const list = await request(app).get("/api/resources").query({ q: title }).set(as("afarmerA"));
    expect(list.status).toBe(200);
    expect(list.body.items.length).toBe(1);
  });
});

describe("fertilizer and disease", () => {
  it("gives safe general guidance, only for own crops", async () => {
    const farm = await request(app).post("/api/farms").set(as("afarmerA")).send({ name: "Test Farm", soilType: "Sandy loam", soilPh: 5 });
    const crop = await request(app).post("/api/crops").set(as("afarmerA")).send({ farmId: farm.body.id, name: "Teff", stage: "VEGETATIVE" });
    cropId = crop.body.id;

    const rec = await request(app).post("/api/fertilizer/recommend").set(as("afarmerA")).send({ cropId });
    expect(rec.status).toBe(201);
    expect(rec.body.fertilizerType).toMatch(/Urea/);
    expect(rec.body.safetyNotes.length).toBeGreaterThan(10);
    expect(rec.body.soilNotes.length).toBe(2);
    expect(rec.body.isGeneralGuidance).toBe(true);
  });

  it("disease detection needs an image and protects history", async () => {
    expect((await request(app).post("/api/disease/detect").set(as("afarmerA"))).status).toBe(400);
    expect((await request(app).get(`/api/disease/history/${ids.aexpert}`).set(as("afarmerA"))).status).toBe(403);
    const own = await request(app).get(`/api/disease/history/${ids.afarmerA}`).set(as("afarmerA"));
    expect(own.status).toBe(200);
    expect(Array.isArray(own.body.items)).toBe(true);
  });
});
