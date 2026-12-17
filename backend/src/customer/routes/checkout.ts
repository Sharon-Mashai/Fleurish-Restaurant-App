import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeCustomer } from "../middleware/authorizeCustomer";
import * as checkoutController from "../controllers/checkout";

const router = Router();

const initializeCheckoutSchema = z.object({
  body: z.object({
    addressId: z.number().int().positive(),
    specialInstructions: z.string().trim().max(500).optional(),
  }),
});

const verifyCheckoutSchema = z.object({
  body: z.object({
    reference: z.string().trim().min(1),
  }),
});

// Public callback: Paystack redirects here after checkout.
router.get("/callback", checkoutController.paystackCallback);

router.post(
  "/initialize",
  authenticate,
  authorizeCustomer,
  validate(initializeCheckoutSchema),
  checkoutController.initializeCheckout,
);

router.post(
  "/verify",
  authenticate,
  authorizeCustomer,
  validate(verifyCheckoutSchema),
  checkoutController.verifyCheckout,
);

export default router;
