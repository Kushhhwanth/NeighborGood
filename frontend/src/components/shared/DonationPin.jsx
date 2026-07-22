import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { getCategoryInfo } from "../../utils/helpers";
import ExpiryCountdown from "./ExpiryCountdown";

const createPin = (emoji) =>
  L.divIcon({
    html: `<div style="
      background:white;
      border:2.5px solid #1D9E75;
      border-radius:50%;
      width:36px;height:36px;
      display:flex;align-items:center;justify-content:center;
      font-size:17px;
      box-shadow:0 2px 8px rgba(0,0,0,0.18)
    ">${emoji}</div>`,
    iconSize:   [36, 36],
    iconAnchor: [18, 36],
    popupAnchor:[0, -36],
       className:  "",
  });

export default function DonationPin({ donation, position, onBook, booking }) {
  const { icon } = getCategoryInfo(donation.category);

  if (!Array.isArray(position) || position.length !== 2) {
    return null;
  }

  const canBook = donation.status === "available";
  const actionLabel = canBook
    ? booking === donation._id
      ? "Booking..."
      : "Book Now"
    : donation.isBookedByMe
      ? "Booked by You"
      : "Unavailable";

  return (
    <Marker position={position} icon={createPin(icon)}>
      <Popup minWidth={200} maxWidth={240}>
        <div style={{ fontSize: "13px" }}>
          <p style={{ fontWeight: 600, marginBottom: 4 }}>{donation.title}</p>
          {donation.category === "food" && donation.serves && (
            <p style={{ color: "#6b7280", fontSize: 12 }}>👥 Serves {donation.serves} people</p>
          )}
          {donation.category !== "food" && donation.quantity && (
            <p style={{ color: "#6b7280", fontSize: 12 }}>📦 {donation.quantity} {donation.unit}</p>
          )}
          {donation.expiresAt && (
            <div style={{ marginTop: 4 }}>
              <ExpiryCountdown expiresAt={donation.expiresAt} />
            </div>
          )}
          <p style={{ color: "#9ca3af", fontSize: 11, marginTop: 4 }}>
            By {donation.createdBy?.name}
          </p>
          <button
            onClick={() => canBook && onBook(donation._id)}
            disabled={!canBook || booking === donation._id}
            style={{
              marginTop: 8, width: "100%",
              background: "#1D9E75", color: "white",
              border: "none", borderRadius: 6,
              padding: "6px 12px", fontSize: 12,
              fontWeight: 600, cursor: "pointer",
              opacity: !canBook || booking === donation._id ? 0.6 : 1,
            }}
          >
            {actionLabel}
          </button>
        </div>
      </Popup>
    </Marker>
  );
}
