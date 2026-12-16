import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeAdmin } from "../middleware/authorizeAdmin";
import { listOrders, showOrder } from "../controllers/order";
import { orderFiltersSchema, orderIdSchema,} from "../validation/order";

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get("/", validate(orderFiltersSchema), listOrders);
router.get("/:id", validate(orderIdSchema), showOrder);

export default router;
