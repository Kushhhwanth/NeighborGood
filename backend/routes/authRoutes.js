import express from "express";
import {
  register,
  login,
  requestLoginOtp,
  verifyLoginOtp,
  forgotPassword,
  resetPassword,
  resetPasswordWithCode,
  changePasswordWithOld,
} from "../controllers/authController.js";
import { uploadDocument } from "../middleware/upload.js";

const router = express.Router();

router.post("/register", uploadDocument.single("proof"), register);
router.post("/login", login);
router.post("/login/request-otp", requestLoginOtp);
router.post("/login/verify-otp", verifyLoginOtp);
router.post("/forgot-password", forgotPassword);
router.post("/change-password-with-old", changePasswordWithOld);
router.post("/reset-password-with-code", resetPasswordWithCode);
router.post("/reset-password/:token", resetPassword);

export default router;
