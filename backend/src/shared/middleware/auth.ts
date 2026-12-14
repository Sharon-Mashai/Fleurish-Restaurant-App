
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    role: "customer" | "admin";
  };
}

interface JwtPayload {
  userId: number;
  role: "customer" | "admin";
}

export const authenticate = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      status: "error",
      message: "Authentication required.",
    });
    return;
  }

  const token = authHeader.split(" ")[1];
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret) {
    res.status(500).json({
      status: "error",
      message: "Authentication service is not configured.",
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;

    if (
      !Number.isSafeInteger(decoded.userId) ||
      decoded.userId <= 0 ||
      !["customer", "admin"].includes(decoded.role)
    ) {
      res.status(401).json({
        status: "error",
        message: "Invalid authentication token.",
      });
      return;
    }

    req.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch {
    res.status(401).json({
      status: "error",
      message: "Invalid or expired authentication token.",
    });
  }
};
