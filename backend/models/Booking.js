import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    donationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverSnapshot: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    donorSnapshot: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
    status: {
      type: String,
      enum: ["booked", "confirmed", "collected"],
      default: "booked",
    },

    collectedAt: Date, // optional
  },
  { timestamps: true }
);

// Prevent duplicate bookings
bookingSchema.index({ donationId: 1 }, { unique: true });

// Faster queries
bookingSchema.index({ receiverId: 1 });
bookingSchema.index({ donorId: 1 });

const Booking =
  mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

export default Booking;
