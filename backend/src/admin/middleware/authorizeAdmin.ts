
import { authorize } from "../../shared/middleware/role";

export const authorizeAdmin = authorize("admin");
