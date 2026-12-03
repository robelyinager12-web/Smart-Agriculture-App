import { Router } from "express";
import * as c from "../controllers/admin.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import {
  categorySchema, categoryUpdateSchema, productStatusSchema, setActiveSchema, verifySchema,
} from "../validators/admin.validator";

const r = Router();
r.use(authenticate, requireRole("ADMIN"));
r.get("/stats", c.stats);
r.get("/users", c.listUsers);
r.patch("/users/:id/active", validateBody(setActiveSchema), c.setActive);
r.get("/experts", c.listExperts);
r.patch("/experts/:id/verify", validateBody(verifySchema), c.verifyExpert); // :id is the expert's user id
r.post("/categories", validateBody(categorySchema), c.createCategory);
r.put("/categories/:id", validateBody(categoryUpdateSchema), c.updateCategory);
r.delete("/categories/:id", c.deleteCategory);
r.patch("/products/:id/status", validateBody(productStatusSchema), c.setProductStatus);
export default r;
