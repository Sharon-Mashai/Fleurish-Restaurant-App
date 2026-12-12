
import { Router } from "express";
import * as profileController from "../controllers/profile";
import { authenticate } from "../middleware/auth";

const router = Router();

router.get("/", authenticate, profileController.getProfile);

export default router;
