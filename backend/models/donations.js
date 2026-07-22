import mongoose from "mongoose";

const donationSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiverType: {
      type: String,
      enum: ["User", "Organisation"],
      default: null,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "receiverType",
      default: null,
    },

    category: {
      type: String,
      required: true,
      enum: ["food", "clothes", "books_stationary", "toys", "other"],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    packagingType: {
      type: String,
      default: null,
    },
    serves: {
      type: Number,
      min: 1,
      default: null,
    },
    quantity: {
      type: Number,
      min: 1,
      default: null,
    },
    unit: {
      type: String,
      default: "",
      trim: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    images: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ["available", "booked", "collected", "expired"],
      default: "available",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

donationSchema.index({ location: "2dsphere" });
donationSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Donation", donationSchema);
