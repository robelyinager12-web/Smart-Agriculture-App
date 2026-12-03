import { Router } from "express";
import * as c from "../controllers/user.controller";
import { authenticate } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { updateProfileSchema } from "../validators/user.validator";

const r = Router();
r.use(authenticate);
r.get("/profile", c.getProfile);
r.put("/profile", validateBody(updateProfileSchema), c.updateProfile);
export default r;
