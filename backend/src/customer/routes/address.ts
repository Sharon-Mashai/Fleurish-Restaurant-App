
import { Router } from "express";
import { z } from "zod";
import * as addressController from "../controllers/address";
import { authenticate } from "../../shared/middleware/auth";
import { authorizeCustomer } from "../middleware/authorizeCustomer";
import { validate } from "../../shared/middleware/validate";

const router = Router();

const addressIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "ID must be a positive integer."),
  }),
});

const createAddressSchema = z.object({
  body: z
    .object({
      label: z.enum(["Home", "Work", "Other"]).optional(),
      recipientName: z.string().trim().min(1).max(150),
      contactNumber: z.string().trim().min(1).max(30),
      streetAddress: z.string().trim().min(1).max(255),
      suburb: z.string().trim().min(1).max(100),
      city: z.string().trim().min(1).max(100),
      province: z.string().trim().min(1).max(100),
      postalCode: z.string().trim().max(20).nullable().optional(),
      country: z.string().trim().min(1).max(100).optional(),
      isDefault: z.boolean().optional(),
    })
    .strict(),
});

const updateAddressSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[1-9]\d*$/, "ID must be a positive integer."),
  }),
  body: z
    .object({
      label: z.enum(["Home", "Work", "Other"]).optional(),
      recipientName: z.string().trim().min(1).max(150).optional(),
      contactNumber: z.string().trim().min(1).max(30).optional(),
      streetAddress: z.string().trim().min(1).max(255).optional(),
      suburb: z.string().trim().min(1).max(100).optional(),
      city: z.string().trim().min(1).max(100).optional(),
      province: z.string().trim().min(1).max(100).optional(),
      postalCode: z.string().trim().max(20).nullable().optional(),
      country: z.string().trim().min(1).max(100).optional(),
      isDefault: z.boolean().optional(),
    })
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one address field must be provided.",
    ),
});

router.use(authenticate, authorizeCustomer);

router.get("/", addressController.getAddresses);

router.post( "/", validate(createAddressSchema), addressController.createAddress,);

router.put( "/:id", validate(updateAddressSchema), addressController.updateAddress,);

router.delete( "/:id", validate(addressIdSchema), addressController.deleteAddress,);

router.patch("/:id/default", validate(addressIdSchema), addressController.setDefaultAddress,);

export default router;
