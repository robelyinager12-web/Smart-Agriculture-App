import { Router } from "express";
import * as c from "../controllers/weather.controller";
import { authenticate } from "../middleware/auth";

const r = Router();
r.use(authenticate);
r.get("/current", c.current);   // ?lat=11.26&lon=37.87
r.get("/forecast", c.forecast); // 5-day forecast
export default r;