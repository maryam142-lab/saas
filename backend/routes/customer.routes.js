import { Router } from "express";
import { listCustomers } from "../controllers/customer.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.get("/", authorizeRoles("admin", "manager", "staff"), listCustomers);

export default router;
