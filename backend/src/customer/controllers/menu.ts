
import { Request, Response, NextFunction } from "express";
import * as menuService from "../services/menu";

export const getCategoryMenu = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const categoryId = Number(req.params.id);

    const result = await menuService.getCategoryMenu(categoryId);

    if (!result) {
      res.status(404).json({
        status: "error",
        message: "Category not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Category menu retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
