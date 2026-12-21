
import { Request, Response, NextFunction } from "express";
import { createCategory, deleteCategory, getCategories, getCategoryById, updateCategory,} from "../services/category";

const isDuplicateCategoryName = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const databaseError = error as {
    code?: string;
    constraint?: string;
  };

  return (
    databaseError.code === "23505" &&
    databaseError.constraint === "categories_name_unique"
  );
};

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
    if (isDuplicateCategoryName(error)) {
      res.status(409).json({
        status: "error",
        message:
          "A category with this name already exists. Please choose a different name.",
      });
      return;
    }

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
