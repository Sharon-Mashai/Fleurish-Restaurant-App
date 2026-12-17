import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../shared/middleware/auth";
import * as orderService from "../services/order";

export const getOrders = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const orders = await orderService.getCustomerOrders(req.user!.userId);

    res.status(200).json({
      status: "success",
      message: "Orders retrieved successfully.",
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const order = await orderService.getCustomerOrderById(
      req.user!.userId,
      Number(req.params.id),
    );

    if (!order) {
      res.status(404).json({
        status: "error",
        message: "Order not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Order retrieved successfully.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};