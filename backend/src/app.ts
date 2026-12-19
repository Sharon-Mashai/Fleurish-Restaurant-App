
import express from "express";
import cors from "cors";
import { pool } from "./config/database";
import { errorHandler } from "./shared/middleware/error";
import authRoutes from "./shared/auth/routes/auth";
import profileRoutes from "./customer/routes/profile";
import addressRoutes from "./customer/routes/address";
import adminCategoryRoutes from "./admin/routes/category";
import adminMenuItemRoutes from "./admin/routes/menuItem";
import adminRestaurantRoutes from "./admin/routes/restaurant";
import adminOrderRoutes from "./admin/routes/order";
import adminAnalyticsRoutes from "./admin/routes/analytics";
import discoveryRoutes from "./customer/routes/discovery";
import menuRoutes from "./customer/routes/menu";
import cartRoutes from "./customer/routes/cart";
import checkoutRoutes from "./customer/routes/checkout";
import customerOrderRoutes from "./customer/routes/order";
import imageRoutes from "./shared/routes/image";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "FLEURISH API",
  });
});

app.get("/api/health/database", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    res.status(200).json({
      status: "ok",
      database: "connected",
      time: result.rows[0].current_time,
    });
  } catch {
    res.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/customer/profile", profileRoutes);
app.use("/api/customer/addresses", addressRoutes);
app.use("/api/customer/discovery", discoveryRoutes);
app.use("/api/customer/menu", menuRoutes);
app.use("/api/customer/cart", cartRoutes);
app.use("/api/customer/checkout", checkoutRoutes);
app.use("/api/customer/orders", customerOrderRoutes);

app.use("/api/admin/categories", adminCategoryRoutes);
app.use("/api/admin/menu-items", adminMenuItemRoutes);
app.use("/api/admin/restaurant", adminRestaurantRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/analytics", adminAnalyticsRoutes);

app.use("/api", imageRoutes);
app.use(errorHandler);

export default app;
