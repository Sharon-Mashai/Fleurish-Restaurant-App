
import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth";
import { authorizeCustomer } from "../middleware/authorizeCustomer";
import * as discoveryController from "../controllers/discovery";

const router = Router();

router.get(
  "/",
  authenticate,
  authorizeCustomer,
  discoveryController.getDiscovery,
);

export default router;
