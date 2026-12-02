import { Router } from "express";
import * as c from "../controllers/farm.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { farmSchema, farmUpdateSchema } from "../validators/farm.validator";

const r = Router();
r.use(authenticate, requireRole("FARMER"));
r.get("/", c.list);
r.post("/", validateBody(farmSchema), c.create);
r.put("/:id", validateBody(farmUpdateSchema), c.update);
r.delete("/:id", c.remove);
export default r;
