import rateLimit from "express-rate-limit";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: process.env.NODE_ENV === "test" ? 1000 : 20,
  standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many attempts, please try again later" },
});

// Per-user limit for AI calls. Must run after authenticate.
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => req.user!.id,
  message: { message: "Too many AI requests, please try again later" },
});
