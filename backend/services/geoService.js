import axios from "axios";
import Donation from "../models/donations.js";
import Booking from "../models/Booking.js";

// Convert address → { lat, lng }
export const getCoordinatesFromAddress = async (address) => {
  if (!address) {
    throw new Error("Address is required");
  }

  try {
    const { data } = await axios.get(
      "https://nominatim.openstreetmap.org/search",
      {
        params: {
          q: address,
          format: "json",
          limit: 1,
        },
        headers: {
          "User-Agent": "neighborgood-app",
        },
      }
    );

    if (!data || data.length === 0) {
      throw new Error("Invalid address");
    }

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  } catch (err) {
    console.error("Geocoding error:", err.message);
    throw new Error("Geocoding failed");
  }
};

export const getNearbyDonations = async ({
  lat,
  lng,
  category,
  minServes,
  maxServes,
  receiverId,
}) => {
  const latitude = Number.parseFloat(lat);
  const longitude = Number.parseFloat(lng);

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    throw new Error("Invalid coordinates");
  }

  let bookedByMeIds = [];

  if (receiverId) {
    bookedByMeIds = await Booking.find({
      receiverId,
      status: { $in: ["booked", "confirmed"] },
    }).distinct("donationId");
  }

  const query = {
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
        $maxDistance: 30000,
      },
    },
    $or: [{ status: "available" }],
  };

  if (bookedByMeIds.length > 0) {
    query.$or.push({
      _id: { $in: bookedByMeIds },
      status: { $in: ["booked", "confirmed"] },
    });
  }

  if (category) {
    query.category = category;
  }

  const min = minServes != null ? Number(minServes) : null;
  const max = maxServes != null ? Number(maxServes) : null;
  const hasMin = Number.isFinite(min);
  const hasMax = Number.isFinite(max);

  if (hasMin || hasMax) {
    query.serves = {};
    if (hasMin) query.serves.$gte = min;
    if (hasMax) query.serves.$lte = max;
  }

  const donations = await Donation.find(query)
    .populate("createdBy", "name")
    .sort({ createdAt: -1 });

  if (!receiverId || bookedByMeIds.length === 0) {
    return donations;
  }

  const bookedSet = new Set(bookedByMeIds.map(String));

  return donations.map((donation) => {
    const plain = donation.toObject();
    plain.isBookedByMe = bookedSet.has(String(donation._id));
    return plain;
  });
};
