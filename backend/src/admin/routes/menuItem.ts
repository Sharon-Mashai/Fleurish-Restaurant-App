
import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeAdmin } from "../middleware/authorizeAdmin";
import {
  addMenuItem,
  editMenuItem,
  listMenuItems,
  removeMenuItem,
  showMenuItem,
} from "../controllers/menuItem";
import {
  menuItemIdSchema,
  createMenuItemSchema,
  updateMenuItemSchema,
} from "../validation/menuItem";

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get("/", listMenuItems);
router.post("/", validate(createMenuItemSchema), addMenuItem);
router.get("/:id", validate(menuItemIdSchema), showMenuItem);
router.patch(
  "/:id",
  validate(menuItemIdSchema),
  validate(updateMenuItemSchema),
  editMenuItem,
);
router.delete("/:id", validate(menuItemIdSchema), removeMenuItem);

export default router;
