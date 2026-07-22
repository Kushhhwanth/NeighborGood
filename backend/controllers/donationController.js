import Donation from "../models/donations.js";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import expiryMap from "../utils/expiryMap.js";
import { AppError } from "../utils/AppError.js";
import cloudinary from "../config/cloudinary.js";

import {
  notifyDonationCreated,
  notifyNearbyReceivers,
} from "../services/notificationService.js";

const isObjectIdLike = (value) => /^[a-fA-F0-9]{24}$/.test(String(value || ""));

// CREATE DONATION
export const postDonation = async (req, res, next) => {
  try {
    // Restrict donation uploads to images only
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        if (file.mimetype === "application/pdf") {
          return next(
            new AppError("PDF files are not allowed for donations", 400)
          );
        }
      }
    }
    const {
      category,
      title,
      description,
      packagingType,
      serves,
      quantity,
      unit,
      coordinates,
      receiverId,
      receiverType,
    } = req.body;

    if (!category || !title || !coordinates) {
      return next(new AppError("Missing required fields", 400));
    }

    if (!req.files || req.files.length === 0) {
      return next(new AppError("At least one photo is required", 400));
    }

    let expiresAt = null;

    if (category === "food") {
      if (!packagingType || !expiryMap[packagingType]) {
        return next(new AppError("Invalid packaging type", 400));
      }
      const hours = expiryMap[packagingType];
      expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    }

    // Upload images to Cloudinary
    const uploadedImages = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await cloudinary.uploader.upload(file.path);
        uploadedImages.push(result.secure_url);
      }
    }  

    let parsedCoordinates = coordinates;

    if (typeof parsedCoordinates === "string") {
      try {
        parsedCoordinates = JSON.parse(parsedCoordinates);
      } catch {
        return next(new AppError("Invalid coordinates", 400));
      }
    }

    if (
      !Array.isArray(parsedCoordinates) ||
      parsedCoordinates.length !== 2 ||
      parsedCoordinates.some((c) => Number.isNaN(Number(c)))
    ) {
      return next(new AppError("Invalid coordinates", 400));
    }

    const normalizedCoordinates = [
      Number(parsedCoordinates[0]),
      Number(parsedCoordinates[1]),
    ];

    const donation = await Donation.create({
      createdBy: req.user._id,
      receiver: receiverId,
      receiverType,
      category,
      title,
      description,
      packagingType,
      serves,
      quantity,
      unit,
      expiresAt,
      paymentStatus: "pending",
      location: {
        type: "Point",
        coordinates: normalizedCoordinates,
      },
      images: uploadedImages, // saved URLs
    });

    await notifyDonationCreated(donation);
    await notifyNearbyReceivers(donation);

    res.status(201).json(donation);
  } catch (err) {
    next(err);
  }
};

// (other methods unchanged)
export const getMyDonations = async (req, res, next) => {
  try {
    const now = new Date();

    // Keep donor view accurate even before cron runs.
    await Donation.updateMany(
      {
        createdBy: req.user._id,
        status: { $in: ["available", "booked"] },
        expiresAt: { $ne: null, $lte: now },
      },
      { $set: { status: "expired" } }
    );

    const donations = await Donation.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    const donationIds = donations.map((d) => d._id);

    const bookings = donationIds.length
      ? await Booking.find({ donationId: { $in: donationIds } })
          .populate("receiverId", "name phone")
          .lean()
      : [];

    const bookedByByDonationId = new Map();
    const unresolvedDonationIds = [];

    for (const booking of bookings) {
      const donationKey = String(booking.donationId);
      const receiver = booking.receiverId;

      if (receiver && typeof receiver === "object" && (receiver.name || receiver.phone)) {
        bookedByByDonationId.set(donationKey, {
          name: receiver.name || "Receiver",
          phone: receiver.phone || "",
        });
        continue;
      }

      if (booking.receiverSnapshot?.name || booking.receiverSnapshot?.phone) {
        bookedByByDonationId.set(donationKey, {
          name: booking.receiverSnapshot.name || "Receiver",
          phone: booking.receiverSnapshot.phone || "",
        });
      }
    }

    for (const donation of donations) {
      if (
        (donation.status === "booked" || donation.status === "collected") &&
        !bookedByByDonationId.has(String(donation._id))
      ) {
        unresolvedDonationIds.push(donation._id);
      }
    }

    // Legacy-data recovery for old booking shapes and missing receiver refs.
    if (unresolvedDonationIds.length > 0) {
      const rawBookings = await Booking.collection
        .find(
          {
            $or: [
              { donationId: { $in: unresolvedDonationIds } },
              { donation: { $in: unresolvedDonationIds } },
            ],
          },
          {
            projection: {
              _id: 1,
              donationId: 1,
              donation: 1,
              receiverId: 1,
              receiver: 1,
              receiverSnapshot: 1,
              receiverName: 1,
              receiverPhone: 1,
            },
          }
        )
        .toArray();

      const receiverIds = new Set();
      const rawBookingByDonationId = new Map();

      for (const b of rawBookings) {
        const donationRef = b.donationId || b.donation;
        if (!donationRef) continue;

        const donationKey = String(donationRef);
        if (!rawBookingByDonationId.has(donationKey)) {
          rawBookingByDonationId.set(donationKey, b);
        }

        const receiverRef = b.receiverId || b.receiver || null;
        if (receiverRef && isObjectIdLike(receiverRef)) {
          receiverIds.add(String(receiverRef));
        }
      }

      const fallbackUsers = receiverIds.size
        ? await User.find({ _id: { $in: [...receiverIds] } })
            .select("name phone")
            .lean()
        : [];

      const fallbackUserMap = new Map(
        fallbackUsers.map((u) => [String(u._id), { _id: u._id, name: u.name, phone: u.phone }])
      );

      const bookingBackfills = [];

      for (const donationId of unresolvedDonationIds) {
        const donationKey = String(donationId);
        if (bookedByByDonationId.has(donationKey)) continue;

        const raw = rawBookingByDonationId.get(donationKey);
        if (!raw) continue;

        let bookedBy = null;
        let receiverObjectId = null;

        const receiverRef = raw.receiverId || raw.receiver || null;
        if (receiverRef && isObjectIdLike(receiverRef)) {
          receiverObjectId = String(receiverRef);
          const receiver = fallbackUserMap.get(receiverObjectId);
          if (receiver) {
            bookedBy = {
              name: receiver.name || "Receiver",
              phone: receiver.phone || "",
            };
          }
        }

        if (!bookedBy && (raw.receiverSnapshot?.name || raw.receiverSnapshot?.phone)) {
          bookedBy = {
            name: raw.receiverSnapshot.name || "Receiver",
            phone: raw.receiverSnapshot.phone || "",
          };
        }

        if (!bookedBy && (raw.receiverName || raw.receiverPhone)) {
          bookedBy = {
            name: raw.receiverName || "Receiver",
            phone: raw.receiverPhone || "",
          };
        }

        if (!bookedBy) continue;

        bookedByByDonationId.set(donationKey, bookedBy);

        // Backfill booking with normalized receiver fields for future queries.
        const normalizedReceiver =
          receiverObjectId && fallbackUserMap.has(receiverObjectId)
            ? fallbackUserMap.get(receiverObjectId)
            : null;

        const setData = {
          receiverSnapshot: {
            name: bookedBy.name || "",
            phone: bookedBy.phone || "",
          },
        };

        if (normalizedReceiver?._id) {
          setData.receiverId = normalizedReceiver._id;
        }

        bookingBackfills.push({
          updateOne: {
            filter: { _id: raw._id },
            update: { $set: setData },
          },
        });
      }

      if (bookingBackfills.length > 0) {
        await Booking.bulkWrite(bookingBackfills);
      }
    }

    const enriched = donations.map((donation) => {
      const plain = donation.toObject();
      const bookedBy = bookedByByDonationId.get(String(donation._id));
      if (bookedBy) plain.bookedBy = bookedBy;
      return plain;
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
};

export const updateDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!donation) return next(new AppError("Donation not found", 404));

    delete req.body.createdBy;
    delete req.body.expiresAt;
    delete req.body.status;

    Object.assign(donation, req.body);

    if (donation.category === "food" && donation.packagingType) {
      const hours = expiryMap[donation.packagingType];
      donation.expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    }

    await donation.save();
    res.json(donation);
  } catch (err) {
    next(err);
  }
};

export const deleteDonation = async (req, res, next) => {
  try {
    const deleted = await Donation.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!deleted) return next(new AppError("Donation not found", 404));

    res.json({ message: "Deleted successfully" });
  } catch (err) {
    next(err);
  }
};
