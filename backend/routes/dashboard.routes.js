import { Router } from "express";
import { getDashboardAnalytics } from "../controllers/dashboard.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { checkSubscription } from "../middleware/subscription.middleware.js";

const router = Router();

router.get(
  "/analytics",
  protect,
  authorizeRoles("admin", "manager"),
  checkSubscription("analytics"),
  getDashboardAnalytics
);

export default router;
