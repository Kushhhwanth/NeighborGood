import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import { DEFAULT_MAP_CENTER, MAP_RADIUS } from "../../utils/constants";
import { resolveLatLngFromCoordinates } from "../../utils/helpers";
import DonationPin from "./DonationPin";

// Fix Leaflet default icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:       "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:     "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

function FitToPoints({ points }) {
  const map = useMap();

  useEffect(() => {
    if (!points.length) return;

    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [32, 32] });
  }, [map, points]);

  return null;
}

export default function MapView({ donations = [], userLocation, onBook, booking }) {
  const userPoint = useMemo(() => {
    if (
      userLocation &&
      Number.isFinite(Number(userLocation.lat)) &&
      Number.isFinite(Number(userLocation.lng))
    ) {
      return [Number(userLocation.lat), Number(userLocation.lng)];
    }
    return null;
  }, [userLocation]);

  const normalizedDonations = useMemo(() => {
    const reference = userPoint ? { lat: userPoint[0], lng: userPoint[1] } : null;

    return donations
      .map((donation) => {
        const point = resolveLatLngFromCoordinates(
          donation?.location?.coordinates,
          reference
        );

        if (!point) return null;

        return {
          donation,
          point: [point.lat, point.lng],
        };
      })
      .filter(Boolean);
  }, [donations, userPoint]);

  const donationPoints = useMemo(
    () => normalizedDonations.map((d) => d.point),
    [normalizedDonations]
  );

  const fitPoints = useMemo(() => {
    if (userPoint) return [userPoint, ...donationPoints];
    return donationPoints;
  }, [userPoint, donationPoints]);

  const center = useMemo(() => {
    if (userPoint) return userPoint;

    if (donationPoints.length > 0) {
      return donationPoints[0];
    }

    return DEFAULT_MAP_CENTER;
  }, [userPoint, donationPoints]);

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm">
      <MapContainer
        center={center}
        zoom={12}
        style={{ height: "320px", width: "100%", zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToPoints points={fitPoints} />

        {userPoint && (
          <>
            <Circle
              center={userPoint}
              radius={MAP_RADIUS}
              pathOptions={{
                color:       "#1D9E75",
                fillColor:   "#1D9E75",
                fillOpacity: 0.06,
                dashArray:   "8 4",
                weight:      2,
              }}
            />
          </>
        )}

        {normalizedDonations.map(({ donation, point }) => (
          <DonationPin
            key={donation._id}
            donation={donation}
            position={point}
            onBook={onBook}
            booking={booking}
          />
        ))}
      </MapContainer>
    </div>
  );
}
