import { Request, Response, NextFunction } from "express";
import { getDashboardAnalytics } from "../services/analytics";

export const showDashboardAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const analytics = await getDashboardAnalytics();

    res.status(200).json({
      status: "success",
      data: { analytics },
    });
  } catch (error) {
    next(error);
  }
};
