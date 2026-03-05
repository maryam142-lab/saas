import { Router } from "express";
import { listUsers, softDeleteUser, updateUserRole } from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { updateUserRoleSchema } from "../validators/user.validators.js";

const router = Router();

router.use(protect, authorizeRoles("admin"));

router.get("/", listUsers);
router.put("/:id/role", validateBody(updateUserRoleSchema), updateUserRole);
router.delete("/:id", softDeleteUser);

export default router;

