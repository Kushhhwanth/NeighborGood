import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import { uploadDocument, uploadImage } from "../middleware/upload.js";

import {
  searchOrganisations,
  getNearbyOrganisations,
  getOrganisationById,
  getAllOrganisations,
  getMyOrganisationApplication,
  createOrganisation,
  applyOrganisation,
  updateOrganisation,
  deleteOrganisation,
  toggleOrganisationActive,
  uploadOrganisationLogo,
} from "../controllers/organisationController.js";

const router = express.Router();

// public
router.get("/", searchOrganisations);
router.get("/search", searchOrganisations);
router.get("/nearby", getNearbyOrganisations);

// admin
router.get("/all", authMiddleware, roleMiddleware("admin"), getAllOrganisations);
router.get("/my-application", authMiddleware, roleMiddleware("receiver"), getMyOrganisationApplication);

router.post("/", authMiddleware, roleMiddleware("admin"), createOrganisation);
router.post(
  "/apply",
  authMiddleware,
  roleMiddleware("receiver"),
  uploadDocument.single("proof"),
  applyOrganisation
);
router.patch("/:id", authMiddleware, roleMiddleware("admin"), updateOrganisation);
router.delete("/:id", authMiddleware, roleMiddleware("admin"), deleteOrganisation);
router.patch("/:id/toggle-active", authMiddleware, roleMiddleware("admin"), toggleOrganisationActive);

// upload logo
router.patch(
  "/:id/logo",
  authMiddleware,
  roleMiddleware("admin"),
  uploadImage.single("image"),
  uploadOrganisationLogo
);

// public single
router.get("/:id", getOrganisationById);

export default router;
