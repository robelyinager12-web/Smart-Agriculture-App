import { Router } from "express";
import * as c from "../controllers/disease.controller";
import { authenticate } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { uploadImage } from "../middleware/upload";

const r = Router();
r.use(authenticate);
r.post("/detect", requireRole("FARMER"), uploadImage, c.detect);
r.get("/history/:userId", requireRole("FARMER", "ADMIN"), c.history);
export default r;
