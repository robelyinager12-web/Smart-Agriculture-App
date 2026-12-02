import { Router } from "express";
import * as c from "../controllers/product.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { productSchema, productUpdateSchema } from "../validators/product.validator";

const r = Router();
r.use(authenticate);
r.get("/categories", c.categories); // must stay above "/:id"
r.get("/", c.list);
r.get("/:id", c.get);
r.post("/", requireRole("FARMER"), validateBody(productSchema), c.create);
r.put("/:id", requireRole("FARMER", "ADMIN"), validateBody(productUpdateSchema), c.update);
r.delete("/:id", requireRole("FARMER", "ADMIN"), c.remove);
export default r;
