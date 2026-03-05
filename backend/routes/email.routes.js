import { Router } from "express";
import { testEmail } from "../controllers/email.controller.js";

const router = Router();

router.get("/test-email", testEmail);

export default router;
