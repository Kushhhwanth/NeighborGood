import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import StatusBadge from "../../components/shared/StatusBadge";
import CategoryBadge from "../../components/shared/CategoryBadge";
import ExpiryCountdown from "../../components/shared/ExpiryCountdown";
import { getMyDonations } from "../../services/donation.service";
import { timeAgo, fullDate } from "../../utils/helpers";

export default function DonationDetail() {
  const { id }       = useParams();
  const navigate     = useNavigate();
  const [donation,   setDonation]   = useState(null);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    getMyDonations()
      .then((r) => {
        const found = r.data.find((d) => d._id === id);
        setDonation(found || null);
      })
      .finally(() => setLoading(false));

  }, [id]);

  if (loading) return <DashboardLayout><Spinner /></DashboardLayout>;
  if (!donation) return <DashboardLayout><p className="text-gray-500 py-8">Donation not found.</p></DashboardLayout>;

  return (
    <DashboardLayout>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-4 text-sm">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="max-w-2xl space-y-4">
        {donation.images?.length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {donation.images.map((img, i) => (
              <img key={i} src={img} alt="" className="h-48 w-auto rounded-xl object-cover flex-shrink-0" />
            ))}
          </div>
        )}

        <div className="card">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <CategoryBadge category={donation.category} />
            <StatusBadge status={donation.status} />
            {donation.expiresAt && donation.status !== "collected" && (
              <ExpiryCountdown expiresAt={donation.expiresAt} />
            )}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{donation.title}</h1>
          {donation.description && <p className="text-gray-600 text-sm mb-4">{donation.description}</p>}

          <div className="grid grid-cols-2 gap-3 text-sm">
            {donation.category === "food" ? (
              <>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Serves</p>
                  <p className="font-semibold">👥 {donation.serves} people</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Packaging</p>
                  <p className="font-semibold capitalize">{donation.packagingType?.replace("_", " ")}</p>
                </div>
              </>
            ) : (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Quantity</p>
                <p className="font-semibold">{donation.quantity} {donation.unit}</p>
              </div>
            )}
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Posted</p>
              <p className="font-semibold text-xs">{timeAgo(donation.createdAt)}</p>
            </div>
            {donation.expiresAt && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Expires</p>
                <p className="font-semibold text-xs">{fullDate(donation.expiresAt)}</p>
              </div>
            )}
          </div>
        </div>

        {donation.status === "booked" && (
          <div className="card border-2 border-yellow-200 bg-yellow-50">
            <h2 className="font-semibold text-yellow-800 mb-2">📦 Booking received!</h2>
            <p className="text-sm text-yellow-700 mb-3">
              A verified receiver has booked this donation and can mark pickup after collection.
            </p>
            <p className="text-sm text-yellow-800 font-medium">
              Booked by {donation.bookedBy?.name || "Receiver"}
              {donation.bookedBy?.phone ? ` • ${donation.bookedBy.phone}` : ""}
            </p>
          </div>
        )}

        {donation.status === "collected" && (
          <div className="card border-2 border-green-200 bg-green-50">
            <p className="text-sm text-green-700 font-medium">
              🎉 This donation has been collected. Thank you for your generosity!
            </p>
            <p className="text-sm text-green-800 font-medium mt-2">
              Collected by {donation.bookedBy?.name || "Receiver"}
              {donation.bookedBy?.phone ? ` • ${donation.bookedBy.phone}` : ""}
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
