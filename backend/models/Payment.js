import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiverType: {
      type: String,
      enum: ["User", "Organisation"],
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "receiverType",
      required: true,
    },

    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      default: null,
    },

    amount: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },

    stripeSessionId: String,
    stripePaymentIntentId: String,
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
