
import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth";
import { validate } from "../../shared/middleware/validate";
import { authorizeAdmin } from "../middleware/authorizeAdmin";
import { addRestaurantDetails, editRestaurantDetails, showRestaurantDetails,} from "../controllers/restaurant";
import { createRestaurantDetailsSchema, updateRestaurantDetailsSchema,} from "../validation/restaurant";

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get("/", showRestaurantDetails);
router.post("/", validate(createRestaurantDetailsSchema), addRestaurantDetails);
router.patch("/", validate(updateRestaurantDetailsSchema), editRestaurantDetails);

export default router;
