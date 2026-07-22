import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import requireVerified from "../middleware/requireVerified.js";

import {
  getNearby,
  bookDonation,
  getMyBookings,
  markAsCollected,
} from "../controllers/receiverController.js";

const router = express.Router();

// Base: /api/receiver

router.get(
  "/nearby",
  authMiddleware,
  roleMiddleware("receiver"),
  requireVerified,
  getNearby
);

router.post(
  "/book/:donationId",
  authMiddleware,
  roleMiddleware("receiver"),
  requireVerified,
  bookDonation
);

router.get(
  "/my-bookings",
  authMiddleware,
  roleMiddleware("receiver"),
  requireVerified,
  getMyBookings
);

router.patch(
  "/collect/:donationId",
  authMiddleware,
  roleMiddleware("receiver"),
  requireVerified,
  markAsCollected
);

export default router;