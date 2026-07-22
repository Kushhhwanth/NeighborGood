import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Clock, BookOpen, PlusCircle, CheckCircle } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import StatusBadge from "../../components/shared/StatusBadge";
import CategoryBadge from "../../components/shared/CategoryBadge";
import ExpiryCountdown from "../../components/shared/ExpiryCountdown";
import { getMyDonations } from "../../services/donation.service";
import { useAuth } from "../../context/AuthContext";
import { timeAgo } from "../../utils/helpers";

export default function DonorDashboard() {
  const { user } = useAuth();
  const displayName = user?.name?.trim() || user?.email?.split("@")?.[0] || "Donor";
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyDonations()
      .then((r) => setDonations(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = [
    {
      label: "Total Posted",
      value: donations.length,
      icon: Package,
      color: "text-blue-500",
    },
    {
      label: "Active",
      value: donations.filter((d) => d.status === "available").length,
      icon: Clock,
      color: "text-green-500",
    },
    {
      label: "Booked",
      value: donations.filter((d) => d.status === "booked").length,
      icon: BookOpen,
      color: "text-yellow-500",
    },
    {
      label: "Collected",
      value: donations.filter((d) => d.status === "collected").length,
      icon: CheckCircle,
      color: "text-purple-500",
    },
  ];

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="page-title">Welcome, {displayName}!</h1>
        <p className="page-subtitle">Here&apos;s an overview of your donations</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card flex items-center gap-3">
            <div className={`p-2.5 rounded-xl bg-gray-50 ${color}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Recent Donations</h2>
        <Link to="/donor/post" className="btn-primary flex items-center gap-2 text-sm">
          <PlusCircle size={16} /> Post Donation
        </Link>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-4">
          {donations.slice(0, 5).map((d) => (
            <Link
              key={d._id}
              to={`/donor/donations/${d._id}`}
              className="card hover:shadow-md transition-shadow block"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <CategoryBadge category={d.category} />
                    <StatusBadge status={d.status} />
                    {d.expiresAt && d.status !== "collected" && (
                      <ExpiryCountdown expiresAt={d.expiresAt} />
                    )}
                  </div>
                  <h3 className="font-semibold text-gray-900 truncate">{d.title}</h3>
                  {(d.status === "booked" || d.status === "collected") && (
                    <p className="text-xs text-gray-600 mt-0.5">
                      {d.status === "collected" ? "Collected by" : "Booked by"} {d.bookedBy?.name || "Receiver"}
                      {d.bookedBy?.phone ? ` • ${d.bookedBy.phone}` : ""}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">{timeAgo(d.createdAt)}</p>
                </div>
                {d.images?.[0] && (
                  <img
                    src={d.images[0]}
                    alt=""
                    className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                  />
                )}
              </div>
            </Link>
          ))}

          {donations.length === 0 && (
            <div className="card text-center py-12">
              <div className="text-4xl mb-3">No Donations</div>
              <p className="text-gray-500 mb-4">You haven&apos;t posted any donations yet</p>
              <Link to="/donor/post" className="btn-primary inline-flex items-center gap-2">
                <PlusCircle size={16} /> Post your first donation
              </Link>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
