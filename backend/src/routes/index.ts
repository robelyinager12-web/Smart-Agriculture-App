import { Router } from "express";
import authRoutes from "./auth.routes";
import userRoutes from "./user.routes";
import farmRoutes from "./farm.routes";
import cropRoutes from "./crop.routes";
import productRoutes from "./product.routes";
import orderRoutes from "./order.routes";

const router = Router();
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/farms", farmRoutes);
router.use("/crops", cropRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes);
export default router;
