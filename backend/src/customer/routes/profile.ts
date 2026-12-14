import { Router } from "express";
import { z } from "zod";
import * as profileController from "../controllers/profile";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";

const router = Router();

const updateProfileSchema = z.object({
  body: z
    .object({
      firstName: z.string().trim().min(1).max(100).optional(),
      lastName: z.string().trim().min(1).max(100).optional(),
      email: z.string().trim().email().max(255).optional(),
      contactNumber: z.string().trim().max(30).nullable().optional(),
    })
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one profile field must be provided.",
    ),
});

router.get("/", authenticate, profileController.getProfile);

router.put(
  "/",
  authenticate,
  validate(updateProfileSchema),
  profileController.updateProfile,
);

export default router;
