
import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth";
import { authorizeAdmin } from "../middleware/authorizeAdmin";
import { showDashboardAnalytics } from "../controllers/analytics";

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get("/", showDashboardAnalytics);

export default router;

