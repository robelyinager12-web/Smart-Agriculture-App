import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

const stamp = Date.now();
const mk = (n: string) => ({ fullName: n, email: `${n}_${stamp}@example.com`, password: "Passw0rd123" });
const farmerA = { ...mk("farmerA"), role: "FARMER" };
const farmerB = { ...mk("farmerB"), role: "FARMER" };
const buyer = { ...mk("buyer"), role: "BUYER" };
const tokens: Record<string, string> = {};
let cropId = "", productId = "", orderId = "";

const reg = async (u: any) => {
  const r = await request(app).post("/api/auth/register").send(u);
  expect(r.status).toBe(201);
  tokens[u.fullName] = r.body.accessToken;
};
const as = (n: string) => ({ Authorization: `Bearer ${tokens[n]}` });

beforeAll(async () => { await reg(farmerA); await reg(farmerB); await reg(buyer); });
afterAll(async () => {
  await prisma.order.deleteMany({ where: { buyer: { email: buyer.email } } });
  await prisma.user.deleteMany({ where: { email: { in: [farmerA.email, farmerB.email, buyer.email] } } });
  await prisma.$disconnect();
});

describe("ownership and roles", () => {
  it("farmer A creates a farm and crop", async () => {
    const farm = await request(app).post("/api/farms").set(as("farmerA")).send({ name: "A Farm", soilPh: 6.5 });
    expect(farm.status).toBe(201);
    const crop = await request(app).post("/api/crops").set(as("farmerA")).send({ farmId: farm.body.id, name: "Teff" });
    expect(crop.status).toBe(201);
    cropId = crop.body.id;
  });

  it("farmer B cannot read, edit or delete A's crop", async () => {
    expect((await request(app).get(`/api/crops/${cropId}`).set(as("farmerB"))).status).toBe(404);
    expect((await request(app).put(`/api/crops/${cropId}`).set(as("farmerB")).send({ name: "Hacked" })).status).toBe(404);
    expect((await request(app).delete(`/api/crops/${cropId}`).set(as("farmerB"))).status).toBe(404);
    const list = await request(app).get("/api/crops").set(as("farmerB"));
    expect(list.body.items).toHaveLength(0);
  });

  it("buyer cannot access farm routes or create products", async () => {
    expect((await request(app).get("/api/farms").set(as("buyer"))).status).toBe(403);
    expect((await request(app).post("/api/products").set(as("buyer")).send({})).status).toBe(403);
  });

  it("rejects invalid ids", async () => {
    expect((await request(app).get("/api/crops/not-a-uuid").set(as("farmerA"))).status).toBe(400);
  });

  it("marketplace and order flow", async () => {
    const cats = await request(app).get("/api/products/categories").set(as("farmerA"));
    expect(cats.body.length).toBeGreaterThan(0);

    const p = await request(app).post("/api/products").set(as("farmerA"))
      .send({ categoryId: cats.body[0].id, name: "White Teff", pricePerUnit: 5000, unit: "quintal", quantityAvailable: 10 });
    expect(p.status).toBe(201);
    productId = p.body.id;

    expect((await request(app).put(`/api/products/${productId}`).set(as("farmerB")).send({ name: "Hacked name" })).status).toBe(404);

    const tooMuch = await request(app).post("/api/orders").set(as("buyer")).send({ items: [{ productId, quantity: 999 }] });
    expect(tooMuch.status).toBe(409);

    const o = await request(app).post("/api/orders").set(as("buyer")).send({ items: [{ productId, quantity: 4 }] });
    expect(o.status).toBe(201);
    expect(Number(o.body.totalAmount)).toBe(20000);
    orderId = o.body.id;

    expect((await request(app).get(`/api/orders/${orderId}`).set(as("farmerB"))).status).toBe(404);
    expect((await request(app).patch(`/api/orders/${orderId}/status`).set(as("buyer")).send({ status: "ACCEPTED" })).status).toBe(403);

    const acc = await request(app).patch(`/api/orders/${orderId}/status`).set(as("farmerA")).send({ status: "ACCEPTED" });
    expect(acc.status).toBe(200);
    const after = await request(app).get(`/api/products/${productId}`).set(as("buyer"));
    expect(Number(after.body.quantityAvailable)).toBe(6);
  });
});
