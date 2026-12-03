import { Router } from "express";
import * as c from "../controllers/notification.controller";
import { authenticate } from "../middleware/auth";

const r = Router();
r.use(authenticate);
r.get("/", c.list);
r.put("/read-all", c.markAllRead);
r.put("/:id/read", c.markRead);
export default r;
