import { Router } from "express";
import { getTenantProfile, updateTenantProfile, updateTenantSubscription } from "../controllers/tenant.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { updateSubscriptionSchema, updateTenantProfileSchema } from "../validators/tenant.validators.js";

const router = Router();

router.get("/me", protect, authorize("admin", "manager"), getTenantProfile);
router.put("/me", protect, authorize("admin", "manager"), validateBody(updateTenantProfileSchema), updateTenantProfile);
router.put(
  "/me/subscription",
  protect,
  authorize("admin"),
  validateBody(updateSubscriptionSchema),
  updateTenantSubscription
);

export default router;
