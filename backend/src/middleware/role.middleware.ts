
import { RequestHandler } from "express";
import { AuthenticatedRequest } from "./auth.middleware";

type UserRole = "customer" | "admin";

export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, res, next) => {
    const authenticatedReq = req as AuthenticatedRequest;

    if (!authenticatedReq.user) {
      res.status(401).json({
        status: "error",
        message: "Authentication required.",
      });
      return;
    }

    if (!allowedRoles.includes(authenticatedReq.user.role)) {
      res.status(403).json({
        status: "error",
        message: "You do not have permission to access this resource.",
      });
      return;
    }

    next();
  };
};
