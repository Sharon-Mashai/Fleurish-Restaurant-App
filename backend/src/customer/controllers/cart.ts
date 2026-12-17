import { Request, Response, NextFunction } from "express";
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
    const { menuItemId, quantity } = req.body;

    const result = await cartService.addToCart(userId, menuItemId, quantity);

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

    next(error);
  }
};
