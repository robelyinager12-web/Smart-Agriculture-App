import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

const stamp = Date.now();
const mk = (n: string, role: string) => ({ fullName: n, email: `${n}_${stamp}@example.com`, password: "Passw0rd123", role });
const farmer = mk("cfarmer", "FARMER");
const expert = mk("cexpert", "EXPERT");
const tokens: Record<string, string> = {};
const as = (n: string) => ({ Authorization: `Bearer ${tokens[n]}` });
let id = "";

beforeAll(async () => {
  for (const u of [farmer, expert]) {
    const r = await request(app).post("/api/auth/register").send(u);
    tokens[u.fullName] = r.body.accessToken;
  }
});
afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [farmer.email, expert.email] } } });
  await prisma.marketPrice.deleteMany({ where: { source: "vitest" } });
  await prisma.$disconnect();
});

describe("consultations", () => {
  it("farmer asks, unverified expert is blocked, verified expert answers", async () => {
    const c = await request(app).post("/api/consultations").set(as("cfarmer"))
      .send({ subject: "Yellow leaves on teff", message: "Leaves turn yellow after rain" });
    expect(c.status).toBe(201);
    id = c.body.id;

    const blocked = await request(app).post(`/api/consultations/${id}/messages`).set(as("cexpert")).send({ body: "Try this" });
    expect(blocked.status).toBe(403);

    await prisma.expertProfile.updateMany({ where: { user: { email: expert.email } }, data: { isVerified: true } });
    const ok = await request(app).post(`/api/consultations/${id}/messages`).set(as("cexpert")).send({ body: "Check drainage" });
    expect(ok.status).toBe(201);

    const detail = await request(app).get(`/api/consultations/${id}`).set(as("cfarmer"));
    expect(detail.body.status).toBe("ANSWERED");
    expect(detail.body.messages).toHaveLength(2);

    const notes = await request(app).get("/api/notifications").set(as("cfarmer"));
    expect(notes.body.unreadCount).toBeGreaterThan(0);
  });

  it("market prices carry source and staleness; only admin can write", async () => {
    const denied = await request(app).post("/api/market-prices").set(as("cfarmer"))
      .send({ commodity: "Teff", market: "Addis Ababa", price: 6000, priceDate: "2026-01-01", source: "vitest" });
    expect(denied.status).toBe(403);

    await prisma.marketPrice.create({
      data: { commodity: "Teff", market: "Bahir Dar", price: 5800, priceDate: new Date("2025-01-01"), source: "vitest" },
    });
    const cmp = await request(app).get("/api/market-prices/compare?commodity=Teff").set(as("cfarmer"));
    expect(cmp.status).toBe(200);
    expect(cmp.body.markets[0].isStale).toBe(true);
    expect(cmp.body.markets[0].source).toBe("vitest");
  });
});
