
import { Request, Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../shared/middleware/auth";
import * as checkoutService from "../services/checkout";
import { initializePaystackTransaction } from "../services/paystack";

export const initializeCheckout = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { addressId, specialInstructions } = req.body;

    const checkout = await checkoutService.createPendingCheckout(
      req.user!.userId,
      addressId,
      specialInstructions,
    );

    const transaction = await initializePaystackTransaction(
      checkout.email,
      checkout.amountInCents,
      checkout.reference,
      checkout.orderId,
    );

    res.status(201).json({
      status: "success",
      message: "Checkout initialized successfully.",
      data: {
        orderId: checkout.orderId,
        amount: checkout.amount,
        currency: "ZAR",
        reference: transaction.reference,
        authorizationUrl: transaction.authorization_url,
        accessCode: transaction.access_code,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { status: number; message: string }> = {
        CUSTOMER_NOT_FOUND: {
          status: 404,
          message: "Customer account not found.",
        },
        ADDRESS_NOT_FOUND: {
          status: 404,
          message: "Delivery address not found.",
        },
        CART_EMPTY: {
          status: 400,
          message: "Your shopping cart is empty.",
        },
        MENU_ITEM_NOT_AVAILABLE: {
          status: 400,
          message: "One or more items in your cart are unavailable.",
        },
        PAYSTACK_NOT_CONFIGURED: {
          status: 503,
          message: "Payment service is not configured.",
        },
        PAYSTACK_CALLBACK_URL_NOT_CONFIGURED: {
          status: 503,
          message: "Payment callback is not configured.",
        },
        PAYSTACK_REQUEST_FAILED: {
          status: 502,
          message: "Could not initialize payment. Please try again.",
        },
      };

      const knownError = messages[error.message];

      if (knownError) {
        res.status(knownError.status).json({
          status: "error",
          message: knownError.message,
        });
        return;
      }
    }

    next(error);
  }
};

export const verifyCheckout = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await checkoutService.verifyCheckoutPayment(
      req.user!.userId,
      req.body.reference,
    );

    res.status(200).json({
      status: "success",
      message: "Payment verified successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { status: number; message: string }> = {
        PAYMENT_NOT_FOUND: {
          status: 404,
          message: "Payment not found for this customer.",
        },
        PAYSTACK_VERIFICATION_MISMATCH: {
          status: 400,
          message: "Payment details could not be verified.",
        },
        PAYMENT_NOT_SUCCESSFUL: {
          status: 400,
          message: "Payment has not been completed successfully.",
        },
        PAYSTACK_NOT_CONFIGURED: {
          status: 503,
          message: "Payment service is not configured.",
        },
        PAYSTACK_REQUEST_FAILED: {
          status: 502,
          message: "Could not verify payment. Please try again.",
        },
      };

      const knownError = messages[error.message];

      if (knownError) {
        res.status(knownError.status).json({
          status: "error",
          message: knownError.message,
        });
        return;
      }
    }

    next(error);
  }
};

export const paystackCallback = (req: Request, res: Response): void => {
  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    res.status(500).send("Frontend URL is not configured.");
    return;
  }

  const callbackUrl = new URL("/checkout/callback", frontendUrl);
  const reference = req.query.reference;

  if (typeof reference !== "string" || !reference.trim()) {
    callbackUrl.searchParams.set("status", "failed");
  } else {
    callbackUrl.searchParams.set("reference", reference);
  }

  res.redirect(302, callbackUrl.toString());
};
