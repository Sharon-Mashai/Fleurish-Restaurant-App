
import { Request, Response, NextFunction } from "express";
import { createRestaurantDetails, getRestaurantDetails, updateRestaurantDetails,} from "../services/restaurant";

export const showRestaurantDetails = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const restaurant = await getRestaurantDetails();

    if (!restaurant) {
      res.status(404).json({
        status: "error",
        message: "Restaurant details not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};

export const addRestaurantDetails = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const restaurant = await createRestaurantDetails(req.body);

    res.status(201).json({
      status: "success",
      message: "Restaurant details created successfully.",
      data: { restaurant },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      res.status(409).json({
        status: "error",
        message: "Restaurant details already exist.",
      });
      return;
    }

    next(error);
  }
};

export const editRestaurantDetails = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const restaurant = await updateRestaurantDetails(req.body);

    if (!restaurant) {
      res.status(404).json({
        status: "error",
        message: "Restaurant details not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Restaurant details updated successfully.",
      data: { restaurant },
    });
  } catch (error) {
    next(error);
  }
};
