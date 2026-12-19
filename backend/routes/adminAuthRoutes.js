import express from "express";
import {
  sendAdminOTP,
  verifyAdminOTP,
} from "../controllers/adminAuthController.js";

const router = express.Router();

router.post("/send-otp", sendAdminOTP);
router.post("/verify-otp", verifyAdminOTP);

export default router;