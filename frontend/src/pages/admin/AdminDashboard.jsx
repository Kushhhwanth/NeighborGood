import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Users, Building2 } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import { getPendingReceivers, getAllReceivers } from "../../services/admin.service";
import { getAllOrganisations } from "../../services/organisation.service";
import { timeAgo } from "../../utils/helpers";

export default function AdminDashboard() {
  const [pendingReceivers, setPendingReceivers] = useState([]);
  const [approved, setApproved] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getPendingReceivers(), getAllReceivers(), getAllOrganisations()])
      .then(([p, a, o]) => {
        setPendingReceivers(p.data);
        setApproved(a.data);
        setOrgs(o.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pendingOrganisations = orgs.filter(
    (org) => String(org?.verificationStatus || "").toLowerCase() === "pending"
  );
  const pendingTotal = pendingReceivers.length + pendingOrganisations.length;
  const recentPending = [
    ...pendingReceivers.map((receiver) => ({
      _id: receiver._id,
      name: receiver.name,
      subtitle: receiver.email,
      createdAt: receiver.createdAt,
      kind: "Receiver",
      to: "/admin/verifications",
    })),
    ...pendingOrganisations.map((org) => ({
      _id: org._id,
      name: org.name,
      subtitle: org.contactEmail,
      createdAt: org.createdAt,
      kind: "Organisation",
      to: "/admin/organisations",
    })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const stats = [
    {
      label: "Pending Verifications",
      value: pendingTotal,
      icon: ShieldCheck,
      color: "text-yellow-500",
      to: "/admin/verifications",
    },
    { label: "Approved Receivers", value: approved.length, icon: Users, color: "text-green-500", to: "/admin/users" },
    { label: "Organisations",         value: orgs.length,     icon: Building2,   color: "text-blue-500",   to: "/admin/organisations"  },
  ];

  return (
    <DashboardLayout>
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-subtitle">Manage receivers and organisations</p>

      {loading ? <Spinner /> : (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            {stats.map((stat) => (
              <Link key={stat.label} to={stat.to} className="card hover:shadow-md transition-shadow flex items-center gap-4">
                <div className={`p-3 rounded-xl bg-gray-50 ${stat.color}`}><stat.icon size={24} /></div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </Link>
            ))}
          </div>

          {pendingTotal > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                  Pending Verifications
                </h2>
                <Link to="/admin/verifications" className="text-sm text-brand-600 hover:underline">View all</Link>
              </div>
              <div className="space-y-2">
                {recentPending.slice(0, 3).map((item) => (
                  <Link
                    key={`${item.kind}-${item._id}`}
                    to={item.to}
                    className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0 hover:bg-gray-50 rounded-lg px-1 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center font-bold text-brand-600 text-sm flex-shrink-0">
                      {item.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                      <p className="text-xs text-gray-500 truncate">{item.subtitle}</p>
                    </div>
                    <span className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex-shrink-0">
                      {item.kind}
                    </span>
                    <span className="text-xs text-gray-400 flex-shrink-0">{timeAgo(item.createdAt)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
