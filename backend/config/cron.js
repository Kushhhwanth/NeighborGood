import cron from "node-cron";
import Donation from "../models/donations.js";
import Notification from "../models/Notification.js";
import { error as logError } from "../utils/logger.js";

// every 10 minutes
cron.schedule("*/10 * * * *", async () => {
  try {
    const now = new Date();

    const expiredDonations = await Donation.find({
      status: { $in: ["available", "booked"] },
      expiresAt: { $lte: now },
    });

    if (!expiredDonations.length) return;

    const donationIds = expiredDonations.map(d => d._id);

    // BULK update (fast)
    await Donation.updateMany(
      { _id: { $in: donationIds } },
      { $set: { status: "expired" } }
    );

    // BULK notifications
    const notifications = expiredDonations.map(donation => ({
      userId: donation.createdBy,
      type: "donation_expired",
      message: `Your donation "${donation.title}" has expired.`,
      donationId: donation._id,
    }));

    await Notification.insertMany(notifications);

    console.log(`Cron: ${expiredDonations.length} donations expired`);
  } catch (err) {
    logError("Cron error:", err.message);
  }
});