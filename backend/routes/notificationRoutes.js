import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getMyNotifications,
  markRead,
  markAllRead,
  deleteNotification,
} from "../controllers/notificationController.js";

const router = express.Router();

// Base: /api/notifications

// all routes require authentication
router.use(authMiddleware);

// fetch latest notifications + unread count
router.get("/my", getMyNotifications);

// mark a single notification as read
router.patch("/read/:id", markRead);

// mark all notifications as read
router.patch("/read-all", markAllRead);

// delete a notification
router.delete("/:id", deleteNotification);

export default router;