
import { z } from "zod";

const menuItemFields = {
  categoryId: z
    .number()
    .int()
    .positive("Category ID must be a positive integer."),
  name: z.string().trim().min(1, "Menu item name is required.").max(150),
  description: z.string().trim().nullable().optional(),
  price: z
    .string()
    .regex(
      /^\d{1,8}(\.\d{1,2})?$/,
      "Price must be a non-negative amount with up to two decimal places.",
    ),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.number().int().min(0).optional(),
  imageId: z.number().int().positive().nullable().optional(),
};

export const createMenuItemSchema = z.object({
  body: z.object(menuItemFields),
});

export const updateMenuItemSchema = z.object({
  body: z
    .object({
      categoryId: menuItemFields.categoryId.optional(),
      name: menuItemFields.name.optional(),
      description: menuItemFields.description,
      price: menuItemFields.price.optional(),
      isAvailable: menuItemFields.isAvailable,
      isFeatured: menuItemFields.isFeatured,
      displayOrder: menuItemFields.displayOrder,
      imageId: menuItemFields.imageId,
    })
    .refine(
      (data) => Object.values(data).some((value) => value !== undefined),
      { message: "At least one menu item field must be provided." },
    ),
});

export const menuItemIdSchema = z.object({
  params: z.object({
    id: z
      .string()
      .regex(/^[1-9]\d*$/, "Menu item ID must be a positive integer."),
  }),
});