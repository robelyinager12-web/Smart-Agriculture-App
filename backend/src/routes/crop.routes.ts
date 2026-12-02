import { Router } from "express";
import * as c from "../controllers/crop.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { activitySchema, cropSchema, cropUpdateSchema } from "../validators/crop.validator";

const r = Router();
r.use(authenticate, requireRole("FARMER"));
r.get("/", c.list);
r.post("/", validateBody(cropSchema), c.create);
r.get("/:id", c.get);
r.put("/:id", validateBody(cropUpdateSchema), c.update);
r.delete("/:id", c.remove);
r.get("/:id/activities", c.listActivities);
r.post("/:id/activities", validateBody(activitySchema), c.addActivity);
export default r;
