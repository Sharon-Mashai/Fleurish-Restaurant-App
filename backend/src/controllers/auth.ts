import { Request, Response, NextFunction } from "express";
import * as authService from "../services/auth";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await authService.register(req.body);

    res.status(201).json({
      status: "success",
      message: "Account created successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await authService.login(req.body);

    res.status(200).json({
      status: "success",
      message: "Login successful.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
