import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Map, BookOpen, AlertCircle } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import { getMyBookings } from "../../services/booking.service";
import { useAuth } from "../../context/AuthContext";

export default function ReceiverDashboard() {
  const { user }   = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    getMyBookings()
      .then((r) => setBookings(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const active    = bookings.filter((b) => b.status !== "collected").length;
  const collected = bookings.filter((b) => b.status === "collected").length;

  const links = [
    { to: "/receiver/browse",        icon: Map,      label: "Browse Nearby",  desc: "Find donations within 30km",  color: "bg-green-50 text-green-600"  },
    { to: "/receiver/bookings",      icon: BookOpen, label: "My Bookings",    desc: `${active} active bookings`,   color: "bg-blue-50 text-blue-600"    },
  ];

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="page-title">Welcome, {user?.name}! 🤝</h1>
        <p className="page-subtitle">Find and book donations near you</p>
      </div>

      {user?.verificationStatus !== "approved" && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3 mb-6">
          <AlertCircle size={20} className="text-yellow-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-yellow-800 text-sm">Account pending approval</p>
            <p className="text-xs text-yellow-700 mt-0.5">Your certificate is under review. You can book donations once an admin approves your account.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-3xl font-bold text-brand-600">{loading ? "—" : active}</p>
          <p className="text-sm text-gray-500 mt-1">Active Bookings</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-gray-700">{loading ? "—" : collected}</p>
          <p className="text-sm text-gray-500 mt-1">Items Collected</p>
        </div>
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Quick Actions</h2>
      <div className="grid gap-3">
        {links.map(({ to, icon: Icon, label, desc, color }) => (
          <Link key={to} to={to} className="card flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className={`p-3 rounded-xl ${color}`}><Icon size={22} /></div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{label}</p>
              <p className="text-xs text-gray-500">{desc}</p>
            </div>
            <span className="text-gray-400 text-lg">→</span>
          </Link>
        ))}
      </div>
    </DashboardLayout>
  );
}
