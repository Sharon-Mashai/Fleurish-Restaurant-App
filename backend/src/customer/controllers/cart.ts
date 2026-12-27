
import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../shared/middleware/auth";
import * as cartService from "../services/cart";

export const getCart = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const result = await cartService.getCart(userId);

    res.status(200).json({
      status: "success",
      message: "Shopping cart retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const addToCart = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { menuItemId, quantity, selectedExtras } = req.body;

    const result = await cartService.addToCart(
      userId,
      menuItemId,
      quantity,
      selectedExtras,
    );

    res.status(201).json({
      status: "success",
      message: "Item added to shopping cart successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "MENU_ITEM_NOT_AVAILABLE") {
      res.status(404).json({
        status: "error",
        message: "Menu item not found or unavailable.",
      });
      return;
    }

    if (error instanceof Error && error.message === "INVALID_EXTRAS_SELECTION") {
      res.status(400).json({
        status: "error",
        message: "One or more selected extras are unavailable for this item.",
      });
      return;
    }

    next(error);
  }
};

export const updateCartItem = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const cartItemId = Number(req.params.cartItemId);
    const { quantity, selectedExtras } = req.body;

    const result = await cartService.updateCartItem(
      userId,
      cartItemId,
      quantity,
      selectedExtras,
    );

    res.status(200).json({
      status: "success",
      message: "Cart item updated successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "CART_ITEM_NOT_FOUND") {
      res.status(404).json({
        status: "error",
        message: "Cart item not found.",
      });
      return;
    }

    if (error instanceof Error && error.message === "INVALID_EXTRAS_SELECTION") {
      res.status(400).json({
        status: "error",
        message: "One or more selected extras are unavailable for this item.",
      });
      return;
    }

    next(error);
  }
};

export const removeCartItem = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const cartItemId = Number(req.params.cartItemId);

    const result = await cartService.removeCartItem(userId, cartItemId);

    res.status(200).json({
      status: "success",
      message: "Cart item removed successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "CART_ITEM_NOT_FOUND") {
      res.status(404).json({
        status: "error",
        message: "Cart item not found.",
      });
      return;
    }

    next(error);
  }
};

export const clearCart = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const result = await cartService.clearCart(userId);

    res.status(200).json({
      status: "success",
      message: "Shopping cart cleared successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
