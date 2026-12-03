import { prisma } from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { getPaging, pageMeta } from "../utils/pagination";

const STALE_DAYS = 14;
const withFlag = <T extends { priceDate: Date }>(p: T) => ({
  ...p, isStale: Date.now() - p.priceDate.getTime() > STALE_DAYS * 86400000,
});

const dateFilter = (q: any) =>
  q.from || q.to ? { priceDate: { ...(q.from && { gte: new Date(q.from) }), ...(q.to && { lte: new Date(q.to) }) } } : {};

export async function list(query: any) {
  const { page, limit, skip, take } = getPaging(query);
  const where: any = {
    ...(query.commodity && { commodity: { contains: query.commodity, mode: "insensitive" } }),
    ...(query.market && { market: { contains: query.market, mode: "insensitive" } }),
    ...(query.region && { region: { contains: query.region, mode: "insensitive" } }),
    ...dateFilter(query),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.marketPrice.findMany({ where, orderBy: { priceDate: "desc" }, skip, take }),
    prisma.marketPrice.count({ where }),
  ]);
  return { items: rows.map(withFlag), meta: pageMeta(page, limit, total) };
}

// Latest known price per market for one commodity.
export async function compare(query: any) {
  if (!query.commodity) throw new ApiError(400, "commodity is required");
  const rows = await prisma.marketPrice.findMany({
    where: { commodity: { equals: query.commodity, mode: "insensitive" } },
    orderBy: [{ market: "asc" }, { priceDate: "desc" }],
    distinct: ["market"],
  });
  const markets = rows.map(withFlag).sort((a, b) => Number(a.price) - Number(b.price));
  return { commodity: query.commodity, markets };
}

export async function history(query: any) {
  if (!query.commodity || !query.market) throw new ApiError(400, "commodity and market are required");
  const rows = await prisma.marketPrice.findMany({
    where: {
      commodity: { equals: query.commodity, mode: "insensitive" },
      market: { equals: query.market, mode: "insensitive" },
      ...dateFilter(query),
    },
    orderBy: { priceDate: "asc" },
    take: 365,
  });
  return { commodity: query.commodity, market: query.market, points: rows.map(withFlag) };
}

export const create = (data: any) => prisma.marketPrice.create({ data });

export async function update(id: string, data: any) {
  const r = await prisma.marketPrice.updateMany({ where: { id }, data });
  if (r.count === 0) throw new ApiError(404, "Price not found");
  return prisma.marketPrice.findUnique({ where: { id } });
}

export async function remove(id: string) {
  const r = await prisma.marketPrice.deleteMany({ where: { id } });
  if (r.count === 0) throw new ApiError(404, "Price not found");
}
