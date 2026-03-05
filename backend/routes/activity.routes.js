import { Router } from "express";
import { listActivityLogs } from "../controllers/activity.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.get("/", authorizeRoles("admin", "manager"), listActivityLogs);

export default router;
