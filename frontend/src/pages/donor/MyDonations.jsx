import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Trash2, Eye } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import StatusBadge from "../../components/shared/StatusBadge";
import CategoryBadge from "../../components/shared/CategoryBadge";
import ExpiryCountdown from "../../components/shared/ExpiryCountdown";
import EmptyState from "../../components/shared/EmptyState";
import ConfirmModal from "../../components/shared/ConfirmModal";
import { getMyDonations, deleteDonation } from "../../services/donation.service";
import { getMyPayments } from "../../services/payment.service";
import { CATEGORIES } from "../../utils/constants";
import { timeAgo } from "../../utils/helpers";

export default function MyDonations() {
  const [donations, setDonations] = useState([]);
  const [moneyDonations, setMoneyDonations] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState("all");
  const [deleteId,  setDeleteId]  = useState(null);
  const [deleting,  setDeleting]  = useState(false);

  const load = async () => {
    setLoading(true);
    const [donationsRes, paymentsRes] = await Promise.allSettled([
      getMyDonations(),
      getMyPayments(),
    ]);

    if (donationsRes.status === "fulfilled") {
      setDonations(donationsRes.value.data);
    } else {
      toast.error("Failed to load donations");
    }

    if (paymentsRes.status === "fulfilled") {
      const completedOrgPayments = (paymentsRes.value.data?.payments || []).filter(
        (payment) => payment.receiverType === "Organisation"
      );
      setMoneyDonations(completedOrgPayments);
    } else {
      toast.error("Failed to load donated money");
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = filter === "all"
    ? donations
    : donations.filter((d) => d.category === filter);

  const totalDonatedAmount = moneyDonations.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const formatInr = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteDonation(deleteId);
      toast.success("Donation deleted");
      setDeleteId(null);
      load();
    } catch { toast.error("Failed to delete"); }
    finally { setDeleting(false); }
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="page-title">My Donations</h1>
          <p className="page-subtitle">{donations.length} total</p>
        </div>
        <Link to="/donor/post" className="btn-primary text-sm">+ Post New</Link>
      </div>

      <div className="card mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Donated Money</h2>
            <p className="text-sm text-gray-500">Your completed money donations to organisations</p>
          </div>
          <p className="text-sm font-semibold text-brand-600">
            Total: {formatInr(totalDonatedAmount)}
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Loading donated money...</p>
        ) : moneyDonations.length === 0 ? (
          <p className="text-sm text-gray-500">No money donations yet.</p>
        ) : (
          <div className="space-y-2">
            {moneyDonations.map((payment) => (
              <div
                key={payment._id}
                className="flex flex-wrap items-center justify-between gap-2 border border-gray-200 rounded-lg px-3 py-2"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {payment.receiver?.name || "Organisation"}
                  </p>
                  <p className="text-xs text-gray-500">{timeAgo(payment.createdAt)}</p>
                </div>
                <p className="font-semibold text-brand-600">{formatInr(payment.amount)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap mb-5">
        <button onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === "all" ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setFilter(c.value)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === c.value ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      {loading ? <Spinner /> : filtered.length === 0 ? (
        <EmptyState icon="📦" title="No donations found" message="Post a donation to get started" />
      ) : (
        <div className="grid gap-4">
          {filtered.map((d) => (
            <div key={d._id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                {d.images?.[0] && (
                  <img src={d.images[0]} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <CategoryBadge category={d.category} />
                    <StatusBadge status={d.status} />
                    {d.expiresAt && d.status !== "collected" && (
                      <ExpiryCountdown expiresAt={d.expiresAt} />
                    )}
                  </div>
                  <h3 className="font-semibold text-gray-900 truncate">{d.title}</h3>
                  {d.category === "food" && d.serves && (
                    <p className="text-xs text-gray-500 mt-0.5">👥 Serves {d.serves} people</p>
                  )}
                  {(d.status === "booked" || d.status === "collected") && (
                    <p className="text-xs text-gray-600 mt-0.5">
                      {d.status === "collected" ? "Collected by" : "Booked by"} {d.bookedBy?.name || "Receiver"}
                      {d.bookedBy?.phone ? ` • ${d.bookedBy.phone}` : ""}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">{timeAgo(d.createdAt)}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <Link to={`/donor/donations/${d._id}`}
                    className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
                    <Eye size={16} />
                  </Link>
                  {d.status === "available" && (
                    <button onClick={() => setDeleteId(d._id)}
                      className="p-2 rounded-lg hover:bg-red-50 text-red-400 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteId && (
        <ConfirmModal
          title="Delete Donation"
          message="Are you sure? This action cannot be undone."
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
          loading={deleting}
        />
      )}
    </DashboardLayout>
  );
}
