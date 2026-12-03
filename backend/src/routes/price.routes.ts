import { Router } from "express";
import * as c from "../controllers/price.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { priceSchema, priceUpdateSchema } from "../validators/price.validator";

const r = Router();
r.use(authenticate);
r.get("/", c.list);
r.get("/compare", c.compare);
r.get("/history", c.history);
r.post("/", requireRole("ADMIN"), validateBody(priceSchema), c.create);
r.put("/:id", requireRole("ADMIN"), validateBody(priceUpdateSchema), c.update);
r.delete("/:id", requireRole("ADMIN"), c.remove);
export default r;
