
import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeAdmin } from "../middleware/authorizeAdmin";
import { addCategory, editCategory, listCategories, removeCategory, showCategory,} from "../controllers/category";
import {categoryIdSchema, createCategorySchema, updateCategorySchema,} from "../validation/category";

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get("/", listCategories);
router.post("/", validate(createCategorySchema), addCategory);
router.get("/:id", validate(categoryIdSchema), showCategory);
router.patch( "/:id", validate(categoryIdSchema), validate(updateCategorySchema), editCategory);
router.delete("/:id", validate(categoryIdSchema), removeCategory);

export default router;
