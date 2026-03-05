import { Router } from "express";
import {
  acceptInvite,
  changePassword,
  createInvite,
  getMe,
  login,
  logout,
  refresh,
  register,
  revoke,
  updateMe,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { checkSubscription } from "../middleware/subscription.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  acceptInviteSchema,
  changePasswordSchema,
  createInviteSchema,
  loginSchema,
  registerSchema,
  revokeTokenSchema,
  updateMeSchema,
} from "../validators/auth.validators.js";

const router = Router();

const registerGate = (req, res, next) => {
  const isPublicSignup = process.env.ALLOW_PUBLIC_SIGNUP === "true";
  if (isPublicSignup) {
    return next();
  }

  return protect(req, res, () => authorizeRoles("admin")(req, res, next));
};

router.post("/register", registerGate, validateBody(registerSchema), register);

router.post("/login", validateBody(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", protect, logout);
router.post("/revoke", protect, authorizeRoles("admin"), validateBody(revokeTokenSchema), revoke);
router.get("/me", protect, getMe);
router.put("/me", protect, validateBody(updateMeSchema), updateMe);
router.put("/me/password", protect, validateBody(changePasswordSchema), changePassword);

router.post(
  "/invites",
  protect,
  authorizeRoles("admin"),
  checkSubscription("users_limit"),
  validateBody(createInviteSchema),
  createInvite
);
router.post("/invites/accept", validateBody(acceptInviteSchema), acceptInvite);

export default router;
