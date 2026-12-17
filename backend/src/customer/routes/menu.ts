
import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeCustomer } from "../middleware/authorizeCustomer";
import * as menuController from "../controllers/menu";


const router = Router();

const categoryIdSchema = z.object({
  params: z.object({
    id: z.string().regex(
      /^[1-9]\d*$/,
      "Category ID must be a positive integer.",
    ),
  }),
});

router.get(
  "/categories/:id",
  authenticate,
  authorizeCustomer,
  validate(categoryIdSchema),
  menuController.getCategoryMenu,
);

export default router;
