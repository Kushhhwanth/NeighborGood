import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "donation_created",
        "donation_booked",
        "donation_collected",

        "new_donation_nearby",
        "booking_confirmed",
        "pickup_marked",

        "account_approved",
        "account_rejected",
        "donation_expired",
        "organisation_donation_received",
      ],
      required: true,
    },

    title: String, // optional but useful

    message: {
      type: String,
      required: true,
    },

    donationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      default: null,
    },

    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);

export default Notification;
