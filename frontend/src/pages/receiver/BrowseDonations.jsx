import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import CategoryBadge from "../../components/shared/CategoryBadge";
import ExpiryCountdown from "../../components/shared/ExpiryCountdown";
import EmptyState from "../../components/shared/EmptyState";
import MapView from "../../components/shared/MapView";
import useGeoLocation from "../../hooks/useGeoLocation";
import { getNearby } from "../../services/donation.service";
import { bookDonation } from "../../services/booking.service";
import { CATEGORIES, SERVES_RANGES } from "../../utils/constants";
import { haversine, resolveLatLngFromCoordinates } from "../../utils/helpers";

export default function BrowseDonations() {
  const { location, error: geoError, loading: geoLoading, refetch } = useGeoLocation();
  const [donations, setDonations] = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [booking,   setBooking]   = useState(null);
  const [category,  setCategory]  = useState("");
  const [serves,    setServes]    = useState(SERVES_RANGES[0]);
  const [view,      setView]      = useState("map"); // "map" | "list"

  const load = useCallback(async () => {
    if (!location) return;
    setLoading(true);
    try {
      const params = { lat: location.lat, lng: location.lng };
      if (category)   params.category   = category;
      if (serves.min) params.minServes  = serves.min;
      if (serves.max) params.maxServes  = serves.max;
      const { data } = await getNearby(params);
      setDonations(data);
    } catch { toast.error("Failed to load nearby donations"); }
    finally { setLoading(false); }
  }, [location, category, serves]);

  useEffect(() => { load(); }, [load]);

  const handleBook = async (donationId) => {
    setBooking(donationId);
    try {
      await bookDonation(donationId);
      toast.success("Booked! Donor has been notified.");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Booking failed");
    } finally {
      setBooking(null);
    }
  };

  if (geoLoading) return (
    <DashboardLayout>
      <div className="flex flex-col items-center justify-center py-16">
        <Spinner />
        <p className="text-gray-500 mt-3 text-sm">Getting your location...</p>
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      <h1 className="page-title">Browse Nearby Donations</h1>
      <p className="page-subtitle">Available within 30km of your location</p>

      {geoError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 text-sm text-red-700">
          <div className="flex items-center justify-between gap-3">
            <span>Location: {geoError}</span>
            <button
              type="button"
              onClick={refetch}
              className="px-3 py-1 rounded-lg border border-red-300 text-red-700 hover:bg-red-100 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="space-y-3 mb-4">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Category</p>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setCategory("")}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${!category ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
              All
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.value} onClick={() => setCategory(c.value)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${category === c.value ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                {c.icon} {c.label}
              </button>
            ))}
          </div>
        </div>

        {(!category || category === "food") && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Serves</p>
            <div className="flex gap-2 flex-wrap">
              {SERVES_RANGES.map((r) => (
                <button key={r.label} onClick={() => setServes(r)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${serves.label === r.label ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* View toggle */}
        <div className="flex gap-2">
          {["map", "list"].map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${view === v ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600"}`}>
              {v === "map" ? "🗺 Map" : "☰ List"}
            </button>
          ))}
        </div>
      </div>

      {loading ? <Spinner /> : donations.length === 0 ? (
        <EmptyState
          icon="🗺️"
          title="No donations nearby"
          message="No available donations found within 30km right now. Check back later!"
        />
      ) : (
        <div className="space-y-4">
          {/* Map */}
          {view === "map" && location && (
            <MapView
              donations={donations}
              userLocation={location}
              onBook={handleBook}
              booking={booking}
            />
          )}

          {/* List */}
          {view === "list" && (
            <div className="grid gap-4">
              {donations.map((d) => {
                const point = resolveLatLngFromCoordinates(
                  d?.location?.coordinates,
                  location
                );
                const dist = location && point
                  ? haversine(location.lat, location.lng, point.lat, point.lng)
                  : null;
                const canBook = d.status === "available";
                const actionLabel = canBook
                  ? booking === d._id
                    ? "Booking..."
                    : "Book Now"
                  : d.isBookedByMe
                    ? "Booked by You"
                    : "Unavailable";

                return (
                  <div key={d._id} className="card hover:shadow-md transition-shadow">
                    <div className="flex gap-4">
                      {d.images?.[0] && (
                        <img src={d.images[0]} alt="" className="w-20 h-20 rounded-lg object-cover flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <CategoryBadge category={d.category} />
                          {d.expiresAt && <ExpiryCountdown expiresAt={d.expiresAt} />}
                          {dist !== null && (
                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                              📍 {dist.toFixed(1)} km
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-gray-900">{d.title}</h3>
                        {d.category === "food" && d.serves && (
                          <p className="text-xs text-gray-500 mt-0.5">👥 Serves {d.serves} people</p>
                        )}
                        {d.category !== "food" && d.quantity && (
                          <p className="text-xs text-gray-500 mt-0.5">📦 {d.quantity} {d.unit}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">By {d.createdBy?.name}</p>
                        <button
                          onClick={() => canBook && handleBook(d._id)}
                          disabled={!canBook || booking === d._id}
                          className="btn-primary text-sm mt-3"
                        >
                          {actionLabel}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
