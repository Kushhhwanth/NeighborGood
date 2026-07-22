import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import { uploadImage } from "../middleware/upload.js";

import {
  postDonation,
  getMyDonations,
  updateDonation,
  deleteDonation,
} from "../controllers/donationController.js";

const router = express.Router();

router.post(
  "/",
  authMiddleware,
  roleMiddleware("donor"),
  uploadImage.array("images", 5), // Cloudinary input
  postDonation
);

router.get("/my", authMiddleware, roleMiddleware("donor"), getMyDonations);
router.patch("/:id", authMiddleware, roleMiddleware("donor"), updateDonation);
router.delete("/:id", authMiddleware, roleMiddleware("donor"), deleteDonation);

export default router;