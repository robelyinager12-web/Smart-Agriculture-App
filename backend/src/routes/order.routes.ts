import { Router } from "express";
import * as c from "../controllers/order.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { orderSchema, orderStatusSchema } from "../validators/order.validator";

const r = Router();
r.use(authenticate);
r.post("/", requireRole("BUYER"), validateBody(orderSchema), c.create);
r.get("/", c.list);
r.get("/:id", c.get);
r.patch("/:id/status", requireRole("FARMER", "BUYER"), validateBody(orderStatusSchema), c.updateStatus);
export default r;
