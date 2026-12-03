import { Router } from "express";
import * as c from "../controllers/ai.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { aiLimiter } from "../middleware/rateLimiter";
import { chatSchema, cropRecommendSchema } from "../validators/ai.validator";

const r = Router();
r.use(authenticate, aiLimiter);
r.post("/chat", validateBody(chatSchema), c.chat);
r.post("/recommend-crops", requireRole("FARMER"), validateBody(cropRecommendSchema), c.recommendCrops);
export default r;
