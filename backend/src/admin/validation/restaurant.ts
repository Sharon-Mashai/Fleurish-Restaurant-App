
import { z } from "zod";

const moneyField = z
  .string()
  .regex(
    /^\d{1,8}(\.\d{1,2})?$/,
    "Amount must be non-negative with up to two decimal places.",
  );

const nullableText = (maxLength: number) =>
  z.string().trim().max(maxLength).nullable().optional();

const imageIdField = z.number().int().positive().nullable().optional();

const imageUrlField = z
  .string()
  .trim()
  .refine(
    (value) =>
      z.string().url().safeParse(value).success ||
      /^\/api\/images\/\d+$/.test(value),
    "Enter a valid image URL.",
  )
  .nullable()
  .optional();


const restaurantFields = {
  name: z.string().trim().min(1, "Restaurant name is required.").max(150),
  description: z.string().trim().nullable().optional(),
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid contact email.")
    .max(255)
    .nullable()
    .optional(),
  contactNumber: nullableText(30),
  streetAddress: nullableText(255),
  suburb: nullableText(100),
  city: nullableText(100),
  province: nullableText(100),
  postalCode: nullableText(20),
  country: z.string().trim().min(1).max(100).optional(),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
 logoUrl: imageUrlField,
coverImageUrl: imageUrlField,
  logoImageId: imageIdField,
  coverImageId: imageIdField,
  openingHours: z.record(z.string(), z.unknown()).optional(),
  deliveryFee: moneyField.optional(),
  minimumOrderAmount: moneyField.optional(),
  isActive: z.boolean().optional(),
};

export const createRestaurantDetailsSchema = z.object({
  body: z.object(restaurantFields),
});

export const updateRestaurantDetailsSchema = z.object({
  body: z
    .object({
      name: restaurantFields.name.optional(),
      description: restaurantFields.description,
      contactEmail: restaurantFields.contactEmail,
      contactNumber: restaurantFields.contactNumber,
      streetAddress: restaurantFields.streetAddress,
      suburb: restaurantFields.suburb,
      city: restaurantFields.city,
      province: restaurantFields.province,
      postalCode: restaurantFields.postalCode,
      country: restaurantFields.country,
      latitude: restaurantFields.latitude,
      longitude: restaurantFields.longitude,
      logoUrl: restaurantFields.logoUrl,
      coverImageUrl: restaurantFields.coverImageUrl,
      logoImageId: restaurantFields.logoImageId,
      coverImageId: restaurantFields.coverImageId,
      openingHours: restaurantFields.openingHours,
      deliveryFee: restaurantFields.deliveryFee,
      minimumOrderAmount: restaurantFields.minimumOrderAmount,
      isActive: restaurantFields.isActive,
    })
    .refine(
      (data) => Object.values(data).some((value) => value !== undefined),
      { message: "At least one restaurant field must be provided." },
    ),
});
