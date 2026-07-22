import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

import {
  getPendingReceivers,
  getAllReceivers,
  getAllDonors,
  approveReceiver,
  rejectReceiver,
  deleteUser,
} from "../controllers/adminController.js";

const router = express.Router();

// Only admin can access all routes
router.use(authMiddleware, roleMiddleware("admin"));

router.get("/pending-receivers", getPendingReceivers);
router.get("/receivers", getAllReceivers);
router.get("/donors", getAllDonors);
router.patch("/approve/:userId", approveReceiver);
router.patch("/reject/:userId", rejectReceiver);
router.delete("/users/:userId", deleteUser);

export default router;
