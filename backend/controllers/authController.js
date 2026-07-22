import User from "../models/User.js";
import Organisation from "../models/Organisation.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { AppError } from "../utils/AppError.js";
import cloudinary from "../config/cloudinary.js";
import validatePassword from "../utils/validatePassword.js";
import {
  sendPasswordResetCodeEmail,
  sendLoginOtpEmail,
} from "../services/emailService.js";
import { getCoordinatesFromAddress } from "../services/geoService.js";

const indianPhoneRegex = /^[6-9]\d{9}$/;
const resetCodeRegex = /^\d{6}$/;
const fallbackCoordinates = [78.4867, 17.385]; // [lng, lat] Hyderabad fallback
const passwordRuleMessage =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.";

const hashResetCode = (code) =>
  crypto.createHash("sha256").update(String(code)).digest("hex");

const generateSixDigitCode = () =>
  String(Math.floor(100000 + Math.random() * 900000));

const authUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  verificationStatus: user.verificationStatus,
});

// REGISTER
export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      orgName,
      orgCategory,
      orgAddress,
      orgDescription,
    } = req.body;
    const normalizedRole = String(role || "").trim().toLowerCase();
    const normalizedName = String(name || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedPassword = String(password || "");
    const normalizedPhone = String(phone || "").trim();
    const normalizedOrgName = String(orgName || "").trim();
    const normalizedOrgCategory = String(orgCategory || "").trim();
    const normalizedOrgAddress = String(orgAddress || "").trim();
    const normalizedOrgDescription = String(orgDescription || "").trim();
    const isOrganisationSignup = normalizedRole === "organization";
    const userRole = isOrganisationSignup ? "receiver" : normalizedRole;

    if (!normalizedRole) {
      return res.status(400).json({ message: "Role is required" });
    }

    if (!["donor", "receiver", "organization"].includes(normalizedRole)) {
      return res.status(400).json({ message: "Invalid role selected" });
    }

    if (userRole === "receiver" && req.file) {
      const mime = req.file.mimetype;

      if (
        !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(mime)
      ) {
        return res.status(400).json({ message: "Invalid file type" });
      }
    }

    let proofUrl = "";

    if (userRole === "receiver") {
      if (!req.file) {
        return res.status(400).json({ message: "Proof document is required" });
      }

      const result = await cloudinary.uploader.upload(req.file.path, {
        resource_type: "auto",
      });

      proofUrl = result.secure_url;
    }

    if (!normalizedName || !normalizedEmail || !normalizedPassword || !normalizedPhone) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!/^\d+$/.test(normalizedPhone)) {
      return res.status(400).json({ message: "Phone number must contain digits only" });
    }

    if (normalizedPhone.length > 10) {
      return res.status(400).json({ message: "Phone number cannot exceed 10 digits" });
    }

    if (normalizedPhone.length < 10) {
      return res.status(400).json({ message: "Phone number must be exactly 10 digits" });
    }

    if (!indianPhoneRegex.test(normalizedPhone)) {
      return res.status(400).json({ message: "Phone number must start with 6, 7, 8, or 9" });
    }

    if (!validatePassword(normalizedPassword)) {
      return res.status(400).json({ message: passwordRuleMessage });
    }

    let organisationPayload = null;
    let usedGeocodeFallback = false;

    if (isOrganisationSignup) {
      if (normalizedOrgCategory && normalizedOrgCategory !== "ngo") {
        return res.status(400).json({
          message: "Only NGO category is allowed for organisation applications",
        });
      }

      if (
        !normalizedOrgName ||
        !normalizedOrgAddress ||
        !normalizedOrgDescription
      ) {
        return res.status(400).json({
          message: "Organisation details are required for organisation signup",
        });
      }

      const orgExists = await Organisation.findOne({
        $or: [{ contactEmail: normalizedEmail }, { contactPhone: normalizedPhone }],
      });

      if (orgExists) {
        return res.status(400).json({
          message: "An organisation with this email or phone already exists",
        });
      }

      let coordinates = fallbackCoordinates;

      try {
        const { lat, lng } = await getCoordinatesFromAddress(normalizedOrgAddress);
        coordinates = [lng, lat];
      } catch (geoErr) {
        usedGeocodeFallback = true;
      }

      organisationPayload = {
        name: normalizedOrgName,
        description: normalizedOrgDescription,
        category: "ngo",
        contactEmail: normalizedEmail,
        contactPhone: normalizedPhone,
        address: normalizedOrgAddress,
        verificationStatus: "pending",
        proofDocument: proofUrl,
        location: {
          type: "Point",
          coordinates,
        },
      };
    }

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: normalizedPhone }],
    });

    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: normalizedPassword,
      role: userRole,
      phone: normalizedPhone,
      proofDocument: proofUrl,
      verificationStatus: userRole === "receiver" ? "pending" : "approved",
    });

    if (organisationPayload) {
      try {
        await Organisation.create({
          ...organisationPayload,
          addedBy: user._id,
        });
      } catch (orgErr) {
        await User.deleteOne({ _id: user._id });
        return next(new AppError(orgErr.message || "Failed to create organisation profile", 400));
      }
    }

    res.status(201).json({
      message: isOrganisationSignup
        ? usedGeocodeFallback
          ? "Registered successfully. Organisation application is pending admin approval (address mapping will be verified by admin)."
          : "Registered successfully. Organisation application is pending admin approval"
        : "Registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        verificationStatus: user.verificationStatus,
      },
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      message: err.message || "Registration failed",
    });
  }
};

// LOGIN
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return next(new AppError("Email and password are required", 400));
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return next(new AppError("Invalid credentials", 401));
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return next(new AppError("Invalid credentials", 401));
    }

    if (user.role === "receiver" && user.verificationStatus !== "approved") {
      return next(new AppError("Your account is pending approval by admin", 403));
    }

    user.loginOtpCodeHash = undefined;
    user.loginOtpCodeExpires = undefined;
    await user.save({ validateBeforeSave: false });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({
      token,
      user: authUserPayload(user),
    });
  } catch (err) {
    next(err);
  }
};

export const requestLoginOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail) {
      return next(new AppError("Email is required", 400));
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (user.role === "admin") {
      return next(new AppError("OTP login is not available for admin accounts", 400));
    }

    if (user.role === "receiver" && user.verificationStatus !== "approved") {
      return next(new AppError("Your account is pending approval by admin", 403));
    }

    const otpCode = generateSixDigitCode();
    user.loginOtpCodeHash = hashResetCode(otpCode);
    user.loginOtpCodeExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    await sendLoginOtpEmail(user.email, otpCode);

    return res.json({
      message: "OTP sent to your email",
      email: user.email,
    });
  } catch (err) {
    next(err);
  }
};

export const verifyLoginOtp = async (req, res, next) => {
  try {
    const { email, code } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedCode = String(code || "").trim();

    if (!normalizedEmail || !normalizedCode) {
      return next(new AppError("Email and OTP are required", 400));
    }

    if (!resetCodeRegex.test(normalizedCode)) {
      return next(new AppError("Enter a valid 6-digit OTP", 400));
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (user.role === "admin") {
      return next(new AppError("OTP login is not available for admin accounts", 400));
    }

    if (!user.loginOtpCodeHash || !user.loginOtpCodeExpires) {
      return next(new AppError("Please request a new OTP by signing in again", 400));
    }

    if (user.loginOtpCodeExpires < Date.now()) {
      return next(new AppError("OTP has expired. Please sign in again", 400));
    }

    const providedCodeHash = hashResetCode(normalizedCode);
    if (providedCodeHash !== user.loginOtpCodeHash) {
      return next(new AppError("Invalid OTP", 400));
    }

    if (user.role === "receiver" && user.verificationStatus !== "approved") {
      return next(new AppError("Your account is pending approval by admin", 403));
    }

    user.loginOtpCodeHash = undefined;
    user.loginOtpCodeExpires = undefined;
    await user.save({ validateBeforeSave: false });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      token,
      user: authUserPayload(user),
    });
  } catch (err) {
    next(err);
  }
};

// CHANGE PASSWORD USING OLD PASSWORD
export const changePasswordWithOld = async (req, res, next) => {
  try {
    const { email, oldPassword, newPassword, confirmNewPassword } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedOldPassword = String(oldPassword || "");
    const normalizedNewPassword = String(newPassword || "");
    const normalizedConfirm = String(confirmNewPassword || "");

    if (!normalizedEmail || !normalizedOldPassword || !normalizedNewPassword || !normalizedConfirm) {
      return next(new AppError("All fields are required", 400));
    }

    if (normalizedOldPassword === normalizedNewPassword) {
      return next(new AppError("New password must be different from old password", 400));
    }

    if (normalizedNewPassword !== normalizedConfirm) {
      return next(new AppError("New password and confirm password do not match", 400));
    }

    if (!validatePassword(normalizedNewPassword)) {
      return next(new AppError(passwordRuleMessage, 400));
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const isMatch = await user.comparePassword(normalizedOldPassword);

    if (!isMatch) {
      return next(new AppError("Old password is incorrect", 401));
    }

    user.password = normalizedNewPassword;
    user.passwordResetCodeHash = undefined;
    user.passwordResetCodeExpires = undefined;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    next(err);
  }
};

// REQUEST PASSWORD RESET CODE (EMAIL)
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail) {
      return next(new AppError("Email is required", 400));
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const resetCode = String(Math.floor(100000 + Math.random() * 900000));

    user.passwordResetCodeHash = hashResetCode(resetCode);
    user.passwordResetCodeExpires = Date.now() + 10 * 60 * 1000;

    await user.save();
    await sendPasswordResetCodeEmail(user.email, resetCode);

    res.json({
      message: "Password reset code sent to your email",
    });
  } catch (err) {
    next(err);
  }
};

// RESET PASSWORD USING EMAIL + CODE
export const resetPasswordWithCode = async (req, res, next) => {
  try {
    const { email, code, newPassword, confirmNewPassword } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedCode = String(code || "").trim();
    const normalizedNewPassword = String(newPassword || "");
    const normalizedConfirm = String(confirmNewPassword || "");

    if (!normalizedEmail || !normalizedCode || !normalizedNewPassword || !normalizedConfirm) {
      return next(new AppError("All fields are required", 400));
    }

    if (!resetCodeRegex.test(normalizedCode)) {
      return next(new AppError("Enter a valid 6-digit code", 400));
    }

    if (normalizedNewPassword !== normalizedConfirm) {
      return next(new AppError("New password and confirm password do not match", 400));
    }

    if (!validatePassword(normalizedNewPassword)) {
      return next(new AppError(passwordRuleMessage, 400));
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (!user.passwordResetCodeHash || !user.passwordResetCodeExpires) {
      return next(new AppError("Please request a password reset code first", 400));
    }

    const isSameAsCurrent = await user.comparePassword(normalizedNewPassword);
    if (isSameAsCurrent) {
      return next(new AppError("New password must be different from old password", 400));
    }

    if (user.passwordResetCodeExpires < Date.now()) {
      return next(new AppError("Reset code has expired. Please request a new code", 400));
    }

    const providedCodeHash = hashResetCode(normalizedCode);

    if (providedCodeHash !== user.passwordResetCodeHash) {
      return next(new AppError("Invalid reset code", 400));
    }

    user.password = normalizedNewPassword;
    user.passwordResetCodeHash = undefined;
    user.passwordResetCodeExpires = undefined;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    next(err);
  }
};

// LEGACY TOKEN RESET FLOW (kept for compatibility)
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    const normalizedPassword = String(password || "");

    if (!normalizedPassword) {
      return next(new AppError("Password is required", 400));
    }

    if (!validatePassword(normalizedPassword)) {
      return next(new AppError(passwordRuleMessage, 400));
    }

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() },
    }).select("+password");

    if (!user) {
      return next(new AppError("Invalid or expired token", 400));
    }

    const isSameAsCurrent = await user.comparePassword(normalizedPassword);
    if (isSameAsCurrent) {
      return next(new AppError("New password must be different from old password", 400));
    }

    user.password = normalizedPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.passwordResetCodeHash = undefined;
    user.passwordResetCodeExpires = undefined;

    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    next(err);
  }
};
