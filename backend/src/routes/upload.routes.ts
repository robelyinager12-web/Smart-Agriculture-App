import { Router } from "express";
import * as c from "../controllers/upload.controller";
import { authenticate } from "../middleware/auth";
import { uploadImage } from "../middleware/upload";

const r = Router();
r.use(authenticate);
r.post("/image", uploadImage, c.image);
export default r;
