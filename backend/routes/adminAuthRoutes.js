
import express from "express";
import {
  sendAdminOTP,
  verifyAdminOTP,
  sendEmailChangeOTP,
  verifyEmailChangeOTP,
} from "../controllers/adminAuthController.js";

import { authenticateAdmin } from "../middleware/adminAuthMiddleware.js";

const router = express.Router();

// Admin login
router.post("/send-otp", sendAdminOTP);
router.post("/verify-otp", verifyAdminOTP);

// Change admin email (protected routes)
router.post(
  "/change-email/send-otp",
  authenticateAdmin,
  sendEmailChangeOTP
);

router.post(
  "/change-email/verify-otp",
  authenticateAdmin,
  verifyEmailChangeOTP
);

export default router;
