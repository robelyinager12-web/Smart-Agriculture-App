import { Router } from "express";
import * as c from "../controllers/resource.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { resourceSchema, resourceUpdateSchema } from "../validators/resource.validator";

const r = Router();
r.use(authenticate);
r.get("/", c.list);
r.get("/:id", c.get);
r.post("/", requireRole("EXPERT", "ADMIN"), validateBody(resourceSchema), c.create);
r.put("/:id", requireRole("EXPERT", "ADMIN"), validateBody(resourceUpdateSchema), c.update);
r.delete("/:id", requireRole("EXPERT", "ADMIN"), c.remove);
export default r;
