import { Router } from "express";
import * as c from "../controllers/fertilizer.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { recommendSchema } from "../validators/fertilizer.validator";

const r = Router();
r.use(authenticate, requireRole("FARMER"));
r.post("/recommend", validateBody(recommendSchema), c.recommend);
r.get("/", c.history);
export default r;
