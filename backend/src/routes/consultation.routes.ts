import { Router } from "express";
import * as c from "../controllers/consultation.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { validateBody } from "../middleware/validate";
import { consultationSchema, messageSchema } from "../validators/consultation.validator";

const r = Router();
r.use(authenticate, requireRole("FARMER", "EXPERT", "ADMIN"));
r.post("/", requireRole("FARMER"), validateBody(consultationSchema), c.create);
r.get("/", c.list);
r.get("/:id", c.get);
r.post("/:id/messages", requireRole("FARMER", "EXPERT"), validateBody(messageSchema), c.addMessage);
r.patch("/:id/close", requireRole("FARMER"), c.close);
export default r;
