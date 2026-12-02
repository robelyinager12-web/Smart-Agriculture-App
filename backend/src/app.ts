import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";

const app = express();

app.set("trust proxy", 1); // required behind Render's proxy
app.use(helmet());
app.use(cors({ origin: (process.env.CORS_ORIGINS || "*").split(",") }));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("combined"));

app.get("/health", (_req, res) => res.json({ status: "ok", service: "backend" }));

export default app;
