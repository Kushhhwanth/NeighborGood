import Notification from "../models/Notification.js";
import User from "../models/User.js";

// ─────────────────────────────────────────────
// Core helper — create a single notification
// ─────────────────────────────────────────────
export const createNotification = async ({
  userId,
  type,
  message,
  donationId = null,
  bookingId = null,
}) => {
  try {
    await Notification.create({
      userId,
      type,
      message,
      donationId,
      bookingId,
    });
  } catch (err) {
    console.error("Notification error:", err.message);
  }
};

// ─────────────────────────────────────────────
// 1. DONOR — donation created
// ─────────────────────────────────────────────
export const notifyDonationCreated = async (donation) => {
  await createNotification({
    userId: donation.createdBy,
    type: "donation_created",
    message: `Your donation "${donation.title}" has been posted successfully.`,
    donationId: donation._id,
  });
};

// ─────────────────────────────────────────────
// 2. DONOR — donation booked
// ─────────────────────────────────────────────
export const notifyDonorBookingMade = async (
  donation,
  receiver,
  booking
) => {
  await createNotification({
    userId: donation.createdBy,
    type: "donation_booked",
    message: `"${donation.title}" was booked by ${receiver.name} (${receiver.phone}).`,
    donationId: donation._id,
    bookingId: booking._id,
  });
};

// ─────────────────────────────────────────────
// 3. DONOR — donation collected
// ─────────────────────────────────────────────
export const notifyDonorCollected = async (
  donation,
  receiver,
  booking
) => {
  await createNotification({
    userId: donation.createdBy,
    type: "donation_collected",
    message: `"${donation.title}" has been picked up by ${receiver.name}.`,
    donationId: donation._id,
    bookingId: booking._id,
  });
};

// ─────────────────────────────────────────────
// 4. NEARBY RECEIVERS — new donation nearby
// ─────────────────────────────────────────────
export const notifyNearbyReceivers = async (donation) => {
  try {
    const nearbyReceivers = await User.find({
      role: "receiver",
      verificationStatus: "approved",
      location: {
        $nearSphere: {
          $geometry: {
            type: "Point",
            coordinates: donation.location.coordinates,
          },
          $maxDistance: 30000, // 30 km
        },
      },
    }).select("_id name");

    if (!nearbyReceivers.length) return;

    const notifications = nearbyReceivers.map((receiver) => ({
      userId: receiver._id,
      type: "new_donation_nearby",
      message:
        donation.category === "food"
          ? `New food donation "${donation.title}" available near you (serves ${donation.serves || "multiple"} people).`
          : `New "${donation.category}" donation "${donation.title}" available near you.`,
      donationId: donation._id,
      isRead: false,
    }));

    await Notification.insertMany(notifications);
  } catch (err) {
    console.error("Nearby notification error:", err.message);
  }
};

// ─────────────────────────────────────────────
// 5. RECEIVER — booking confirmed
// ─────────────────────────────────────────────
export const notifyReceiverBookingConfirmed = async (
  donation,
  receiverId,
  booking
) => {
  await createNotification({
    userId: receiverId,
    type: "booking_confirmed",
    message: `Your booking for "${donation.title}" has been confirmed.`,
    donationId: donation._id,
    bookingId: booking._id,
  });
};

// ─────────────────────────────────────────────
// 6. RECEIVER — pickup marked (self confirmation)
// ─────────────────────────────────────────────
export const notifyReceiverPickupMarked = async (
  donation,
  receiverId,
  booking
) => {
  await createNotification({
    userId: receiverId,
    type: "pickup_marked",
    message: `You collected "${donation.title}".`,
    donationId: donation._id,
    bookingId: booking._id,
  });
};

// ORGANISATION USER - money donation received
export const notifyOrganisationDonationReceived = async ({
  organisationUserId,
  donorName,
  amount,
  donationId = null,
}) => {
  if (!organisationUserId) return;

  const formattedAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

  await createNotification({
    userId: organisationUserId,
    type: "organisation_donation_received",
    message: `${donorName || "A donor"} donated ${formattedAmount} to your organisation.`,
    donationId,
  });
};
