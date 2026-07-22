import Organisation from "../models/Organisation.js";
import User from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import cloudinary from "../config/cloudinary.js";
import { getCoordinatesFromAddress } from "../services/geoService.js";

const fallbackCoordinates = [78.4867, 17.385]; // [lng, lat] Hyderabad fallback

// ─────────────────────────────────────────────
// CREATE ORGANISATION (ADMIN)
// ─────────────────────────────────────────────
export const createOrganisation = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      contactEmail,
      contactPhone,
      address,
    } = req.body;

    const normalizedCategory = String(category || "ngo")
      .trim()
      .toLowerCase();

    // Basic validation
    if (!name || !contactEmail || !address) {
      return next(new AppError("Required fields are missing", 400));
    }

    if (normalizedCategory !== "ngo") {
      return next(new AppError("Only NGO category is allowed for organisations", 400));
    }

    // Convert address → coordinates (OpenStreetMap)
    let coordinates = fallbackCoordinates;
    let usedGeocodeFallback = false;

    try {
      const { lat, lng } = await getCoordinatesFromAddress(address);
      coordinates = [lng, lat];
    } catch (geoErr) {
      usedGeocodeFallback = true;
    }

    const org = await Organisation.create({
      name,
      description,
      category: "ngo",
      contactEmail,
      contactPhone,
      address,
      verificationStatus: "approved",
      location: {
        type: "Point",
        coordinates,
      },
      addedBy: req.user._id,
    });

    res.status(201).json({
      message: usedGeocodeFallback
        ? "Organisation created successfully (address mapping will be verified by admin)."
        : "Organisation created successfully",
      organisation: org,
    });
  } catch (err) {
    next(err);
  }
};

// APPLY AS ORGANISATION (RECEIVER)
export const applyOrganisation = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      contactEmail,
      contactPhone,
      address,
    } = req.body;

    const normalizedName = String(name || "").trim();
    const normalizedDescription = String(description || "").trim();
    const normalizedCategory = String(category || "").trim();
    const normalizedEmail = String(contactEmail || "").trim().toLowerCase();
    const normalizedPhone = String(contactPhone || "").trim();
    const normalizedAddress = String(address || "").trim();
    const proofFile = req.file;

    if (normalizedCategory && normalizedCategory !== "ngo") {
      return next(new AppError("Only NGO category is allowed for organisation applications", 400));
    }

    if (!proofFile) {
      return next(new AppError("Organisation certificate is required", 400));
    }

    if (
      !normalizedName ||
      !normalizedDescription ||
      !normalizedEmail ||
      !normalizedPhone ||
      !normalizedAddress
    ) {
      return next(new AppError("All fields are required", 400));
    }

    const existing = await Organisation.findOne({
      $or: [{ contactEmail: normalizedEmail }, { contactPhone: normalizedPhone }],
    });

    if (existing) {
      return next(
        new AppError("An organisation with this email or phone already exists", 400)
      );
    }

    let coordinates = fallbackCoordinates;
    let usedGeocodeFallback = false;

    try {
      const { lat, lng } = await getCoordinatesFromAddress(normalizedAddress);
      coordinates = [lng, lat];
    } catch (geoErr) {
      usedGeocodeFallback = true;
    }

    const proofUpload = await cloudinary.uploader.upload(proofFile.path, {
      resource_type: "auto",
    });

    const org = await Organisation.create({
      name: normalizedName,
      description: normalizedDescription,
      category: "ngo",
      contactEmail: normalizedEmail,
      contactPhone: normalizedPhone,
      address: normalizedAddress,
      verificationStatus: "pending",
      proofDocument: proofUpload.secure_url,
      location: {
        type: "Point",
        coordinates,
      },
      addedBy: req.user._id,
    });

    res.status(201).json({
      message: usedGeocodeFallback
        ? "Organisation application submitted and is pending admin approval (address mapping will be verified by admin)."
        : "Organisation application submitted and is pending admin approval",
      organisation: org,
    });
  } catch (err) {
    next(err);
  }
};

export const getAllOrganisations = async (req, res, next) => {
  try {
    const orgs = await Organisation.find().sort({ createdAt: -1 });
    res.json(orgs);
  } catch (err) {
    next(err);
  }
};

export const getMyOrganisationApplication = async (req, res, next) => {
  try {
    const application = await Organisation.findOne({ addedBy: req.user._id }).sort({
      createdAt: -1,
    });

    res.json({ application: application || null });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// SEARCH ORGANISATIONS
// ─────────────────────────────────────────────
export const searchOrganisations = async (req, res, next) => {
  try {
    const { q } = req.query;

    const query = q
      ? { name: { $regex: q, $options: "i" } }
      : {};

    const orgs = await Organisation.find({
      ...query,
      isActive: true,
      verificationStatus: "approved",
    }).populate("addedBy", "role verificationStatus");

    const eligibleOrgs = orgs.filter(
      (org) =>
        org?.addedBy?.role === "receiver" &&
        org?.addedBy?.verificationStatus === "approved"
    );

    res.json(eligibleOrgs);
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// NEARBY ORGANISATIONS
// ─────────────────────────────────────────────
export const getNearbyOrganisations = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return next(new AppError("Latitude and Longitude required", 400));
    }

    const orgs = await Organisation.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: 30000, // 30km
        },
      },
      isActive: true,
      verificationStatus: "approved",
    });

    res.json(orgs);
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// GET SINGLE ORGANISATION
// ─────────────────────────────────────────────
export const getOrganisationById = async (req, res, next) => {
  try {
    const org = await Organisation.findOne({
      _id: req.params.id,
      isActive: true,
      verificationStatus: "approved",
    });

    if (!org) {
      return next(new AppError("Organisation not found", 404));
    }

    res.json(org);
  } catch (err) {
    next(err);
  }
};

export const updateOrganisation = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      contactEmail,
      contactPhone,
      address,
      services,
      verificationStatus,
    } = req.body;
    const normalizedCategory =
      category !== undefined ? String(category || "").trim().toLowerCase() : undefined;
    const normalizedVerificationStatus =
      verificationStatus !== undefined
        ? String(verificationStatus || "").trim().toLowerCase()
        : undefined;

    const org = await Organisation.findById(req.params.id);

    if (!org) {
      return next(new AppError("Organisation not found", 404));
    }

    if (name !== undefined) org.name = name;
    if (description !== undefined) org.description = description;
    if (normalizedCategory !== undefined) {
      if (normalizedCategory !== "ngo") {
        return next(new AppError("Only NGO category is allowed for organisations", 400));
      }
      org.category = "ngo";
    }
    if (contactEmail !== undefined) org.contactEmail = contactEmail;
    if (contactPhone !== undefined) org.contactPhone = contactPhone;
    if (services !== undefined) org.services = services;
    if (normalizedVerificationStatus !== undefined) {
      if (!["pending", "approved", "rejected"].includes(normalizedVerificationStatus)) {
        return next(new AppError("Invalid verification status", 400));
      }
      org.verificationStatus = normalizedVerificationStatus;
      if (normalizedVerificationStatus === "approved") {
        org.isActive = true;
      } else if (normalizedVerificationStatus === "rejected") {
        org.isActive = false;
      }
    }

    if (address && address !== org.address) {
      const { lat, lng } = await getCoordinatesFromAddress(address);
      org.address = address;
      org.location = {
        type: "Point",
        coordinates: [lng, lat],
      };
    }

    await org.save();

    if (normalizedVerificationStatus !== undefined && org.addedBy) {
      const linkedUser = await User.findById(org.addedBy);
      if (linkedUser && linkedUser.role === "receiver") {
        linkedUser.verificationStatus = normalizedVerificationStatus;
        await linkedUser.save();
      }
    }

    res.json({
      message: "Organisation updated successfully",
      organisation: org,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteOrganisation = async (req, res, next) => {
  try {
    const org = await Organisation.findById(req.params.id);

    if (!org) {
      return next(new AppError("Organisation not found", 404));
    }

    await org.deleteOne();

    res.json({ message: "Organisation deleted successfully" });
  } catch (err) {
    next(err);
  }
};

export const toggleOrganisationActive = async (req, res, next) => {
  try {
    const org = await Organisation.findById(req.params.id);

    if (!org) {
      return next(new AppError("Organisation not found", 404));
    }

    org.isActive = !org.isActive;
    await org.save();

    res.json({
      message: `Organisation ${org.isActive ? "activated" : "deactivated"} successfully`,
      organisation: org,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// UPLOAD ORGANISATION LOGO
// ─────────────────────────────────────────────
export const uploadOrganisationLogo = async (req, res, next) => {
  try {
    const org = await Organisation.findById(req.params.id);

    if (!org) {
      return next(new AppError("Organisation not found", 404));
    }

    if (!req.file) {
      return next(new AppError("No image uploaded", 400));
    }

    const result = await cloudinary.uploader.upload(req.file.path);

    org.logo = result.secure_url;
    await org.save();

    res.json({
      message: "Logo uploaded successfully",
      logo: org.logo,
    });
  } catch (err) {
    next(err);
  }
};
