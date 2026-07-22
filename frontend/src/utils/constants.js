// 🌐 API
export const API_URL =
  import.meta.env.VITE_API_URL || "/api";

// 👤 Roles (must match backend exactly)
export const ROLES = {
  DONOR: "donor",
  RECEIVER: "receiver",
  ADMIN: "admin",
};

// 🎯 Receiver Types (for polymorphic payments)
export const RECEIVER_TYPES = {
  USER: "User",
  ORGANISATION: "Organisation",
};

// 📦 Categories (must match backend enum EXACTLY)
export const CATEGORIES = Object.freeze([
  { value: "food",             label: "Food",               icon: "🍱", hasExpiry: true  },
  { value: "clothes",          label: "Clothes",            icon: "👕", hasExpiry: false },
  { value: "books_stationary", label: "Books & Stationery", icon: "📚", hasExpiry: false },
  { value: "toys",             label: "Toys",               icon: "🧸", hasExpiry: false },
  { value: "other",            label: "Other",              icon: "📦", hasExpiry: false },
]);

// 🧊 Packaging Types (used for expiry calculation)
export const PACKAGING_TYPES = Object.freeze([
  { value: "sealed",      label: "Sealed / Packed",   hours: 24 },
  { value: "unpacked",    label: "Unpacked / Cooked", hours: 12 },
  { value: "perishable",  label: "Perishable",        hours: 6  },
  { value: "raw_produce", label: "Raw Produce",       hours: 48 },
  { value: "frozen",      label: "Frozen",            hours: 72 },
]);

// 🍽️ Serves Range (for filtering)
export const SERVES_RANGES = Object.freeze([
  { label: "Any",     min: null, max: null },
  { label: "1–10",    min: 1,    max: 10   },
  { label: "10–50",   min: 10,   max: 50   },
  { label: "50–100",  min: 50,   max: 100  },
  { label: "100–500", min: 100,  max: 500  },
  { label: "500+",    min: 500,  max: null },
]);

// 🗺️ Map Defaults (fallback only)
export const DEFAULT_MAP_CENTER = [17.3850, 78.4867]; // Hyderabad
export const MAP_RADIUS = 30000; // 30km (in meters)
