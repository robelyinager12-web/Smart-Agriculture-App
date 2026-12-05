export const money = (v: string | number): string => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  const [int, dec] = n.toFixed(2).split(".");
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${dec === "00" ? "" : `.${dec}`} ETB`;
};

export const qtyStr = (v: string | number): string => {
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : "—";
};

// Asks Cloudinary for a smaller image so lists load fast on slow networks.
export const thumb = (url: string, width = 400): string =>
  url.includes("/upload/") ? url.replace("/upload/", `/upload/w_${width},c_limit,q_auto/`) : url;

export const amount = (v: string | number): string => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  const [int, dec] = n.toFixed(2).split(".");
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${dec === "00" ? "" : `.${dec}`}`;
};
