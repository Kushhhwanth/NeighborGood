import User from "../models/User.js";
import Organisation from "../models/Organisation.js";
import { AppError } from "../utils/AppError.js";

const removeUserAndLinkedOrganisations = async (user) => {
  await Organisation.updateMany(
    { addedBy: user._id },
    { verificationStatus: "rejected", isActive: false }
  );

  await user.deleteOne();
};

export const getPendingReceivers = async (req, res, next) => {
  try {
    const users = await User.find({
      role: "receiver",
      verificationStatus: "pending",
    }).select("-password");

    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const approveReceiver = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) return next(new AppError("User not found", 404));

    if (user.role !== "receiver") {
      return next(new AppError("Not a receiver", 400));
    }

    user.verificationStatus = "approved";
    await Promise.all([
      user.save(),
      Organisation.updateMany(
        { addedBy: user._id },
        { verificationStatus: "approved", isActive: true }
      ),
    ]);

    res.json({ message: "Receiver approved" });
  } catch (err) {
    next(err);
  }
};

export const rejectReceiver = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) return next(new AppError("User not found", 404));

    await removeUserAndLinkedOrganisations(user);

    res.json({ message: "Receiver rejected and removed" });
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) return next(new AppError("User not found", 404));

    if (user.role === "admin") {
      return next(new AppError("Admin users cannot be deleted", 400));
    }

    if (String(user._id) === String(req.user._id)) {
      return next(new AppError("You cannot delete your own account", 400));
    }

    await removeUserAndLinkedOrganisations(user);

    res.json({ message: "User deleted successfully" });
  } catch (err) {
    next(err);
  }
};

export const getAllReceivers = async (req, res, next) => {
  try {
    const users = await User.find({
      role: "receiver",
      verificationStatus: "approved",
    }).select("-password");

    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const getAllDonors = async (req, res, next) => {
  try {
    const users = await User.find({
      role: { $regex: /^donor$/i },
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (err) {
    next(err);
  }
};
