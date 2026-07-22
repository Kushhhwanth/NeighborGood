import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import User from "../models/User.js";

const router = express.Router();
const indianPhoneRegex = /^[6-9]\d{9}$/;

router.get("/profile", authMiddleware, (req, res) => {
  res.json(req.user);
});

router.patch("/profile", authMiddleware, async (req, res) => {
  try {
    if (req.user.role === "admin") {
      return res.status(403).json({
        message: "Admin profile updates are not supported here",
      });
    }

    if (req.user.role === "receiver") {
      return res.status(403).json({
        message: "Receiver profile details are view-only and cannot be edited",
      });
    }

    const normalizedName = String(req.body?.name || "").trim();
    const normalizedEmail = String(req.body?.email || "")
      .trim()
      .toLowerCase();
    const normalizedPhone = String(req.body?.phone || "").trim();

    if (!normalizedName || !normalizedEmail || !normalizedPhone) {
      return res.status(400).json({ message: "Name, email, and phone are required" });
    }

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }

    if (!/^\d+$/.test(normalizedPhone)) {
      return res.status(400).json({ message: "Phone number must contain digits only" });
    }

    if (normalizedPhone.length !== 10) {
      return res.status(400).json({ message: "Phone number must be exactly 10 digits" });
    }

    if (!indianPhoneRegex.test(normalizedPhone)) {
      return res.status(400).json({
        message: "Phone number must start with 6, 7, 8, or 9",
      });
    }

    const existing = await User.findOne({
      _id: { $ne: req.user._id },
      $or: [{ email: normalizedEmail }, { phone: normalizedPhone }],
    });

    if (existing) {
      if (existing.email === normalizedEmail) {
        return res.status(400).json({ message: "Email already in use" });
      }
      return res.status(400).json({ message: "Phone number already in use" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        name: normalizedName,
        email: normalizedEmail,
        phone: normalizedPhone,
      },
      { new: true, runValidators: true }
    ).select("-password");

    return res.json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: "Email or phone is already in use" });
    }
    return res.status(500).json({ message: "Failed to update profile" });
  }
});

router.patch("/location", authMiddleware, async (req, res) => {
  try {
    const { lat, lng } = req.body || {};
    const latitude = Number.parseFloat(lat);
    const longitude = Number.parseFloat(lng);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ message: "Valid latitude and longitude are required" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        location: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
      },
      { new: true, runValidators: true }
    ).select("-password");

    res.json({
      message: "Location updated",
      user: updatedUser,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to update location" });
  }
});

export default router;
