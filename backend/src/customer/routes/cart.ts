import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeCustomer } from "../middleware/authorizeCustomer";
import * as cartController from "../controllers/cart";

const router = Router();

const addToCartSchema = z.object({
  body: z.object({
    menuItemId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(99),
  }),
});

router.get("/", authenticate, authorizeCustomer, cartController.getCart);

router.post(
  "/items",
  authenticate,
  authorizeCustomer,
  validate(addToCartSchema),
  cartController.addToCart,
);

export default router;
