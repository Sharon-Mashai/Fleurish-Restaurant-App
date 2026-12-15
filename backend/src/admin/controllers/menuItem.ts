
import { Request, Response, NextFunction } from "express";
import { createMenuItem, deleteMenuItem, getMenuItems, getMenuItemById, updateMenuItem,} from "../services/menuItem";

export const listMenuItems = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const menuItems = await getMenuItems();

    res.status(200).json({
      status: "success",
      data: { menuItems },
    });
  } catch (error) {
    next(error);
  }
};

export const showMenuItem = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const menuItem = await getMenuItemById(Number(req.params.id));

    if (!menuItem) {
      res.status(404).json({
        status: "error",
        message: "Menu item not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      data: { menuItem },
    });
  } catch (error) {
    next(error);
  }
};

export const addMenuItem = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const menuItem = await createMenuItem(req.body);

    res.status(201).json({
      status: "success",
      message: "Menu item created successfully.",
      data: { menuItem },
    });
  } catch (error) {
    next(error);
  }
};

export const editMenuItem = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const menuItem = await updateMenuItem(
      Number(req.params.id),
      req.body,
    );

    if (!menuItem) {
      res.status(404).json({
        status: "error",
        message: "Menu item not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Menu item updated successfully.",
      data: { menuItem },
    });
  } catch (error) {
    next(error);
  }
};

export const removeMenuItem = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const deleted = await deleteMenuItem(Number(req.params.id));

    if (!deleted) {
      res.status(404).json({
        status: "error",
        message: "Menu item not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Menu item deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
