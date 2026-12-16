import { Request, Response, NextFunction } from "express";
import { getOrderById, getOrders } from "../services/order";

export const listOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const orders = await getOrders({
      status: req.query.status as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
    });

    res.status(200).json({
      status: "success",
      data: { orders },
    });
  } catch (error) {
    next(error);
  }
};

export const showOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const order = await getOrderById(Number(req.params.id));

    if (!order) {
      res.status(404).json({
        status: "error",
        message: "Order not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};
