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

export const refresh = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (typeof refreshToken !== "string" || !refreshToken.trim()) {
      res.status(400).json({
        status: "error",
        message: "Refresh token is required.",
      });
      return;
    }

    const result = await authService.refresh(refreshToken);

    res.status(200).json({
      status: "success",
      message: "Tokens refreshed successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (typeof refreshToken !== "string" || !refreshToken.trim()) {
      res.status(400).json({
        status: "error",
        message: "Refresh token is required.",
      });
      return;
    }

    await authService.logout(refreshToken);

    res.status(200).json({
      status: "success",
      message: "Logged out successfully.",
    });
  } catch (error) {
    next(error);
  }
};