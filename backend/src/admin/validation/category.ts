import { z } from "zod";

const categoryFields = {
  name: z.string().trim().min(1, "Category name is required.").max(100),
  description: z.string().trim().nullable().optional(),
  imageUrl: z.string().trim().url("Enter a valid image URL.").nullable().optional(),
  imageId: z.number().int().positive().nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
};

export const createCategorySchema = z.object({
  body: z.object(categoryFields),
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: categoryFields.name.optional(),
    description: categoryFields.description,
    imageUrl: categoryFields.imageUrl,
    imageId: categoryFields.imageId,
    displayOrder: categoryFields.displayOrder,
    isActive: categoryFields.isActive,
  }).refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: "At least one category field must be provided." }
  ),
});

export const categoryIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "Category ID must be a positive integer."),
  }),
});