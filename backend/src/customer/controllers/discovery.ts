
import { Request, Response, NextFunction } from "express";
import * as discoveryService from "../services/discovery";

export const getDiscovery = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const discovery = await discoveryService.getCustomerDiscovery();

    res.status(200).json({
      status: "success",
      message: "Restaurant discovery data retrieved successfully.",
      data: discovery,
    });
  } catch (error) {
    next(error);
  }
};
