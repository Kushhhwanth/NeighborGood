import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import StatusBadge from "../../components/shared/StatusBadge";
import CategoryBadge from "../../components/shared/CategoryBadge";
import EmptyState from "../../components/shared/EmptyState";
import { getMyBookings, markPickedUp } from "../../services/booking.service";
import { timeAgo } from "../../utils/helpers";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [marking,  setMarking]  = useState(null);

  const load = () => {
    setLoading(true);
    getMyBookings()
      .then((r) => setBookings(r.data))
      .catch(() => toast.error("Failed to load bookings"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handlePickup = async (donationId) => {
    setMarking(donationId);
    try {
      await markPickedUp(donationId);
      toast.success("Marked as picked up! 🎉 Thank you!");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to mark pickup");
    } finally {
      setMarking(null);
    }
  };

  const statusOrder = { booked: 0, collected: 1 };
  const sorted = [...bookings].sort((a, b) =>
    (statusOrder[a.donationId?.status] ?? 0) - (statusOrder[b.donationId?.status] ?? 0)
  );

  return (
    <DashboardLayout>
      <h1 className="page-title">My Bookings</h1>
      <p className="page-subtitle">{bookings.length} total bookings</p>

      {loading ? <Spinner /> : bookings.length === 0 ? (
        <EmptyState icon="📋" title="No bookings yet" message="Browse nearby donations and book one to get started" />
      ) : (
        <div className="grid gap-4">
          {sorted.map((b) => {
            const donation = b.donationId;
            if (!donation) return null;
            const donor = donation.createdBy;
            const donorName = donor?.name || "Donor";
            const donorPhone = donor?.phone || "Phone not available";
            return (
              <div key={b._id} className="card">
                <div className="flex items-start gap-4">
                  {donation.images?.[0] && (
                    <img src={donation.images[0]} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge category={donation.category} />
                        <StatusBadge status={donation.status} />
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs font-semibold text-gray-900 truncate max-w-[170px]">{donorName}</p>
                        <p className="text-xs text-gray-500">{donorPhone}</p>
                      </div>
                    </div>
                    <h3 className="font-semibold text-gray-900">{donation.title}</h3>
                    <p className="text-xs text-gray-400 mt-1">Booked {timeAgo(b.createdAt)}</p>

                    {/* Status steps */}
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {["booked", "collected"].map((s, i) => (
                        <div key={s} className="flex items-center gap-1">
                          <div className={`w-2.5 h-2.5 rounded-full transition-colors ${
                            statusOrder[donation.status] >= i ? "bg-brand-500" : "bg-gray-200"
                          }`} />
                          <span className={`text-[11px] capitalize ${
                            statusOrder[donation.status] >= i ? "text-brand-600 font-medium" : "text-gray-400"
                          }`}>{s}</span>
                          {i < 1 && <div className={`w-5 h-px ${statusOrder[donation.status] > i ? "bg-brand-400" : "bg-gray-200"}`} />}
                        </div>
                      ))}
                    </div>

                    {donation.status === "booked" && (
                      <button
                        onClick={() => handlePickup(donation._id)}
                        disabled={marking === donation._id}
                        className="btn-primary text-sm mt-3"
                      >
                        {marking === donation._id ? "Marking..." : "✓ Mark as Picked Up"}
                      </button>
                    )}

                    {donation.status === "collected" && (
                      <p className="text-xs text-green-700 bg-green-50 px-3 py-1.5 rounded-lg mt-3 inline-block">
                        ✅ Collected — thank you!
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
