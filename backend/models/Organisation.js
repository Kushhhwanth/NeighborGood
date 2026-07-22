import mongoose from "mongoose";

const organisationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    description: { type: String, required: true },

    category: {
      type: String,
      enum: ["ngo", "ashram", "orphanage", "old_age_home", "other"],
      required: true,
    },

    contactEmail: {
      type: String,
      required: true,
      unique: true,
    },

    contactPhone: {
      type: String,
      required: true,
      unique: true,
    },

    address: { type: String, required: true },

    logo: {
      type: String,
      default: "", // Cloudinary URL
    },

    proofDocument: {
      type: String,
      default: "",
    },

    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: {
        type: [Number],
        required: true, // [lng, lat]
      },
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    isActive: { type: Boolean, default: true },

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    services: [String],
  },
  { timestamps: true }
);

// indexes
organisationSchema.index({ location: "2dsphere" });
organisationSchema.index({ name: 1 });

const Organisation =
  mongoose.models.Organisation ||
  mongoose.model("Organisation", organisationSchema);

export default Organisation;
