import { Request, Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../shared/middleware/auth";
import * as addressService from "../services/address";

export const getAddresses = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const addresses = await addressService.getAddresses(req.user!.userId);

    res.status(200).json({
      status: "success",
      message: "Addresses retrieved successfully.",
      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

export const createAddress = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const address = await addressService.createAddress(
      req.user!.userId,
      req.body
    );

    if (!address) {
      res.status(404).json({
        status: "error",
        message: "User not found.",
      });
      return;
    }

    res.status(201).json({
      status: "success",
      message: "Address created successfully.",
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

export const updateAddress = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const address = await addressService.updateAddress(
      req.user!.userId,
      req.params.id as string,
      req.body
    );

    if (!address) {
      res.status(404).json({
        status: "error",
        message: "Address not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Address updated successfully.",
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAddress = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const deleted = await addressService.deleteAddress(
      req.user!.userId,
      req.params.id as string
    );

    if (!deleted) {
      res.status(404).json({
        status: "error",
        message: "Address not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Address deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const setDefaultAddress = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const address = await addressService.setDefaultAddress(
      req.user!.userId,
      req.params.id as string
    );

    if (!address) {
      res.status(404).json({
        status: "error",
        message: "Address not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Default address updated successfully.",
      data: address,
    });
  } catch (error) {
    next(error);
  }
};