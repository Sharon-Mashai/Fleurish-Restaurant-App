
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
    selectedExtras: z.array(z.string().min(1)).max(4).optional(),
  }),
});

const updateCartItemSchema = z.object({
  body: z.object({
    quantity: z.number().int().min(1).max(99).optional(),
    selectedExtras: z.array(z.string().min(1)).max(4).optional(),
  }).refine(
    ({ quantity, selectedExtras }) =>
      quantity !== undefined || selectedExtras !== undefined,
    "Provide a quantity or extras selection to update.",
  ),
});

const cartItemParamsSchema = z.object({
  params: z.object({
    cartItemId: z.string().regex(/^\d+$/),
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

router.patch(
  "/items/:cartItemId",
  authenticate,
  authorizeCustomer,
  validate(cartItemParamsSchema),
  validate(updateCartItemSchema),
  cartController.updateCartItem,
);

router.delete(
  "/items/:cartItemId",
  authenticate,
  authorizeCustomer,
  validate(cartItemParamsSchema),
  cartController.removeCartItem,
);

router.delete(
  "/",
  authenticate,
  authorizeCustomer,
  cartController.clearCart,
);

export default router;
