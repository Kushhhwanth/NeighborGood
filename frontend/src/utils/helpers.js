import { formatDistanceToNow, format } from "date-fns";
import { CATEGORIES } from "./constants";

export const timeAgo = (date) => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return formatDistanceToNow(parsed, { addSuffix: true });
};

export const fullDate = (date) => {
  if (!date) return "";
  return format(new Date(date), "dd MMM yyyy, hh:mm a");
};

export const countdown = (expiresAt) => {
  if (!expiresAt)
    return { label: "No expiry", urgency: "low" };

  const diff = new Date(expiresAt) - new Date();

  if (diff <= 0)
    return { label: "Expired", urgency: "expired" };

  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);

  const label =
    hrs > 0
      ? `${hrs}h ${mins}m left`
      : mins > 0
      ? `${mins}m left`
      : "Ending soon";

  const urgency = hrs >= 4 ? "low" : hrs >= 1 ? "medium" : "high";

  return { label, urgency };
};

const geoDistanceKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const haversine = (lat1, lng1, lat2, lng2) => {
  return Number(geoDistanceKm(lat1, lng1, lat2, lng2).toFixed(1));
};

const isValidLatLng = (lat, lng) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  Math.abs(lat) <= 90 &&
  Math.abs(lng) <= 180;

// Handles mixed coordinate order from legacy data by choosing the candidate
// closer to the receiver's current location when available.
export const resolveLatLngFromCoordinates = (coords, reference = null) => {
  const a = Number(coords?.[0]);
  const b = Number(coords?.[1]);

  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

  const candidates = [
    { lat: b, lng: a }, // expected format: [lng, lat]
    { lat: a, lng: b }, // legacy/swapped format: [lat, lng]
  ].filter((c) => isValidLatLng(c.lat, c.lng));

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  const refLat = Number(reference?.lat);
  const refLng = Number(reference?.lng);
  if (!isValidLatLng(refLat, refLng)) return candidates[0];

  let best = candidates[0];
  let bestDist = geoDistanceKm(refLat, refLng, best.lat, best.lng);

  for (let i = 1; i < candidates.length; i += 1) {
    const c = candidates[i];
    const d = geoDistanceKm(refLat, refLng, c.lat, c.lng);
    if (d < bestDist) {
      best = c;
      bestDist = d;
    }
  }

  return best;
};

export const getCategoryInfo = (value) => {
  const category = CATEGORIES.find((c) => c.value === value);
  return category || { icon: "📦", label: value };
};
