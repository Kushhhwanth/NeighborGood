import { getNearbyDonations } from "../services/geoService.js";
import Booking from "../models/Booking.js";
import Donation from "../models/donations.js";
import User from "../models/User.js";
import { AppError } from "../utils/AppError.js";

import {
  notifyDonorBookingMade,
  notifyReceiverBookingConfirmed,
  notifyDonorCollected,
  notifyReceiverPickupMarked,
} from "../services/notificationService.js";

const isObjectIdLike = (value) => /^[a-fA-F0-9]{24}$/.test(String(value || ""));

// ─────────────────────────────────────────────
// GET NEARBY DONATIONS
// ─────────────────────────────────────────────
export const getNearby = async (req, res, next) => {
  try {
    const { lat, lng, category, minServes, maxServes } = req.query;

    if (!lat || !lng) {
      return next(new AppError("Latitude and longitude required", 400));
    }

    const donations = await getNearbyDonations({
      lat,
      lng,
      category,
      minServes,
      maxServes,
      receiverId: req.user._id,
    });

    res.json(donations);
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// BOOK DONATION
// ─────────────────────────────────────────────
export const bookDonation = async (req, res, next) => {
  try {
    const { donationId } = req.params;
    const now = new Date();

    // Atomic reservation: only one request can move status from
    // "available" -> "booked", even under exact same-time races.
    const donation = await Donation.findOneAndUpdate(
      {
        _id: donationId,
        status: "available",
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      },
      { $set: { status: "booked" } },
      { new: true }
    );

    if (!donation) {
      const existing = await Donation.findById(donationId).select("status expiresAt");

      if (!existing) {
        return next(new AppError("Donation not found", 404));
      }

      if (existing.expiresAt && existing.expiresAt <= now) {
        await Donation.updateOne(
          { _id: donationId, status: existing.status },
          { $set: { status: "expired" } }
        );
        return next(new AppError("Donation has expired", 400));
      }

      return next(new AppError("Donation already booked or unavailable", 400));
    }

    const donor = donation.createdBy
      ? await User.findById(donation.createdBy).select("name phone")
      : null;

    let booking;
    try {
      booking = await Booking.create({
        donationId: donation._id,
        receiverId: req.user._id,
        receiverSnapshot: {
          name: req.user?.name || "",
          phone: req.user?.phone || "",
        },
        donorId: donation.createdBy || null,
        donorSnapshot: {
          name: donor?.name || "",
          phone: donor?.phone || "",
        },
      });
    } catch (err) {
      // Handle rare duplicate booking race cleanly.
      if (err?.code === 11000) {
        return next(new AppError("Already booked by someone else", 400));
      }

      // Compensation: if booking creation fails unexpectedly, release reservation.
      await Donation.updateOne(
        { _id: donation._id, status: "booked" },
        { $set: { status: "available" } }
      );
      throw err;
    }

    // Notifications
    await notifyDonorBookingMade(donation, req.user, booking);
    await notifyReceiverBookingConfirmed(
      donation,
      req.user._id,
      booking
    );

    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// GET MY BOOKINGS
// ─────────────────────────────────────────────
export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      receiverId: req.user._id,
    })
      .populate({
        path: "donationId",
        select: "title category status location images serves quantity unit createdBy",
        populate: {
          path: "createdBy",
          select: "name phone",
        },
      })
      .populate("donorId", "name phone")
      .sort({ createdAt: -1 });

    const plain = bookings.map((b) => b.toObject());

    const unresolvedDonationIds = [];
    const fallbackDonorIds = new Set();

    for (const booking of plain) {
      const donation = booking.donationId;
      if (!donation) continue;

      // Prefer donation creator, then donor linked directly on booking, then donor snapshot.
      if (!donation.createdBy && booking.donorId) {
        donation.createdBy = booking.donorId;
      }

      if (!donation.createdBy && booking.donorSnapshot?.name) {
        donation.createdBy = {
          name: booking.donorSnapshot.name,
          phone: booking.donorSnapshot.phone || "",
        };
      }

      if (!donation.createdBy && donation._id) {
        unresolvedDonationIds.push(donation._id);
      }
    }

    // Legacy-data recovery:
    // for old donation docs, donor can exist under alternate keys.
    if (unresolvedDonationIds.length > 0) {
      const rawDonations = await Donation.collection
        .find(
          { _id: { $in: unresolvedDonationIds } },
          { projection: { _id: 1, createdBy: 1, donorId: 1, donor: 1, userId: 1 } }
        )
        .toArray();

      const donationToDonorId = new Map();
      for (const d of rawDonations) {
        const donorRef =
          d.createdBy ||
          d.donorId ||
          d.donor ||
          d.userId ||
          null;

        if (donorRef) {
          const id = String(donorRef);
          if (isObjectIdLike(id)) {
            donationToDonorId.set(String(d._id), id);
            fallbackDonorIds.add(id);
          }
        }
      }

      const fallbackUsers = fallbackDonorIds.size
        ? await User.find({ _id: { $in: [...fallbackDonorIds] } })
            .select("name phone")
            .lean()
        : [];

      const fallbackUserMap = new Map(
        fallbackUsers.map((u) => [String(u._id), { _id: u._id, name: u.name, phone: u.phone }])
      );

      const bookingBackfills = [];

      for (const booking of plain) {
        const donation = booking.donationId;
        if (!donation || donation.createdBy) continue;

        const donorId = donationToDonorId.get(String(donation._id));
        if (!donorId) continue;

        const donor = fallbackUserMap.get(donorId);
        if (!donor) continue;

        donation.createdBy = donor;

        // Backfill booking for future fast reads.
        bookingBackfills.push({
          updateOne: {
            filter: { _id: booking._id },
            update: {
              $set: {
                donorId: donor._id,
                donorSnapshot: { name: donor.name || "", phone: donor.phone || "" },
              },
            },
          },
        });
      }

      if (bookingBackfills.length > 0) {
        await Booking.bulkWrite(bookingBackfills);
      }
    }

    res.json(plain);
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// MARK AS COLLECTED
// ─────────────────────────────────────────────
export const markAsCollected = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.donationId);

    if (!donation) {
      return next(new AppError("Donation not found", 404));
    }

    if (donation.status !== "booked") {
      return next(new AppError("Only booked donations can be collected", 400));
    }

    // ensure correct receiver
    const booking = await Booking.findOne({
      donationId: donation._id,
      receiverId: req.user._id,
    });

    if (!booking) {
      return next(new AppError("Not authorized for this booking", 403));
    }

    donation.status = "collected";
    booking.status = "collected";
    booking.collectedAt = new Date();
    await booking.save();
    await donation.save();

    // Notifications
    await notifyDonorCollected(donation, req.user, booking);
    await notifyReceiverPickupMarked(
      donation,
      req.user._id,
      booking
    );

    res.json({ message: "Marked as collected" });
  } catch (err) {
    next(err);
  }
};
