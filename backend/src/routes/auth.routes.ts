import { Router } from "express";
import * as c from "../controllers/auth.controller";
import { validateBody } from "../middleware/validate";
import { authLimiter } from "../middleware/rateLimiter";
import { forgotSchema, loginSchema, refreshSchema, registerSchema, resetSchema } from "../validators/auth.validator";

const r = Router();
r.use(authLimiter);
r.post("/register", validateBody(registerSchema), c.register);
r.post("/login", validateBody(loginSchema), c.login);
r.post("/refresh", validateBody(refreshSchema), c.refresh);
r.post("/logout", validateBody(refreshSchema), c.logout);
r.post("/forgot-password", validateBody(forgotSchema), c.forgotPassword);
r.post("/reset-password", validateBody(resetSchema), c.resetPassword);
export default r;
