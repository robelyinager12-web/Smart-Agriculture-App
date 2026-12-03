import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import { env } from "./config/env";
import routes from "./routes";
import { apiLimiter } from "./middleware/rateLimiter";
import { errorHandler, notFound } from "./middleware/errorHandler";

const app = express();

app.set("trust proxy", 1); // required behind Render's proxy
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS === "*" ? true : env.CORS_ORIGINS.split(",") }));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
if (env.NODE_ENV !== "test") app.use(morgan("combined"));

app.get("/health", (_req, res) => res.json({ status: "ok", service: "backend" }));
app.use("/api", apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
