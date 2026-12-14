
import { authorize } from "../../shared/middleware/role";

export const authorizeCustomer = authorize("customer");
