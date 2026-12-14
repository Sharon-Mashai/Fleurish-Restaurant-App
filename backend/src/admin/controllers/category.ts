
import { Request, Response, NextFunction } from "express";
import { createCategory, deleteCategory, getCategories, getCategoryById, updateCategory,} from "../services/category";

export const listCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const categories = await getCategories();

    res.status(200).json({
      status: "success",
      data: { categories },
    });
  } catch (error) {
    next(error);
  }
};

export const showCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const category = await getCategoryById(Number(req.params.id));

    if (!category) {
      res.status(404).json({
        status: "error",
        message: "Category not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

export const addCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const category = await createCategory(req.body);

    res.status(201).json({
      status: "success",
      message: "Category created successfully.",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

export const editCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const category = await updateCategory(
      Number(req.params.id),
      req.body
    );

    if (!category) {
      res.status(404).json({
        status: "error",
        message: "Category not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Category updated successfully.",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

export const removeCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const deleted = await deleteCategory(Number(req.params.id));

    if (!deleted) {
      res.status(404).json({
        status: "error",
        message: "Category not found.",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Category deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
