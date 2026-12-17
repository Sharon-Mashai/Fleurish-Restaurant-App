import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../shared/middleware/auth";
import { authorizeCustomer } from "../middleware/authorizeCustomer";
import { validate } from "../../shared/middleware/validate";
import * as orderController from "../controllers/order";

const router = Router();

const orderIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "ID must be a positive integer."),
  }),
});

router.use(authenticate, authorizeCustomer);

router.get("/", orderController.getOrders);

router.get(
  "/:id",
  validate(orderIdSchema),
  orderController.getOrderById,
);

export default router;