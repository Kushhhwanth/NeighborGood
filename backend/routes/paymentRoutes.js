import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import {
  createPayment,
  getMyPayments,
  getReceivedPayments,
  getMyReceivedPayments,
  verifyPaymentSession,
} from "../controllers/paymentControllerV2.js";

const router = express.Router();

router.post("/", authMiddleware, createPayment);
router.get("/my", authMiddleware, getMyPayments);
router.get("/received", authMiddleware, roleMiddleware("admin"), getReceivedPayments);
router.get("/received/me", authMiddleware, roleMiddleware("receiver"), getMyReceivedPayments);
router.get("/verify", verifyPaymentSession);

export default router;
