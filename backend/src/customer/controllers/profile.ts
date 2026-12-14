import { Request, Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../shared/middleware/auth";
import * as profileService from "../services/profile";

export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({
        status: "error",
        message: "Authentication required.",
      });
      return;
    }

    const profile = await profileService.getProfile(userId);

    if (!profile) {
      res.status(404).json({
        status: "error",
        message: "User profile not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Profile retrieved successfully.",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authenticatedReq = req as AuthenticatedRequest;
    const userId = authenticatedReq.user?.userId;

    if (!userId) {
      res.status(401).json({
        status: "error",
        message: "Authentication required.",
      });
      return;
    }

    const profile = await profileService.updateProfile(userId, req.body);

    if (!profile) {
      res.status(404).json({
        status: "error",
        message: "User profile not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Profile updated successfully.",
      data: profile,
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      res.status(409).json({
        status: "error",
        message: "This email address is already in use.",
      });
      return;
    }

    next(error);
  }
};
