import { useEffect, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import {
  getAllReceivers,
  getAllDonors,
  deleteUser,
} from "../../services/admin.service";
import { timeAgo } from "../../utils/helpers";

export default function AllUsers() {
  const [receivers, setReceivers] = useState([]);
  const [donors, setDonors] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [activeSection, setActiveSection] = useState("receivers");
  const [deletingId, setDeletingId] = useState(null);

  const load = () => {
    setLoading(true);

    Promise.allSettled([getAllReceivers(), getAllDonors()])
      .then(([receiversRes, donorsRes]) => {
        if (receiversRes.status === "fulfilled") {
          setReceivers(Array.isArray(receiversRes.value.data) ? receiversRes.value.data : []);
        } else {
          toast.error("Failed to load receivers");
        }

        if (donorsRes.status === "fulfilled") {
          setDonors(Array.isArray(donorsRes.value.data) ? donorsRes.value.data : []);
        } else {
          toast.error("Failed to load donors");
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;

    setDeletingId(userId);
    try {
      await deleteUser(userId);
      toast.success("User deleted successfully");
      setReceivers((prev) => prev.filter((u) => u._id !== userId));
      setDonors((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete user");
    } finally {
      setDeletingId(null);
    }
  };

  const users = activeSection === "receivers" ? receivers : donors;
  const normalizedSearch = String(search || "").trim().toLowerCase();

  const filtered = users.filter(
    (r) => {
      const name = String(r?.name || "").toLowerCase();
      const email = String(r?.email || "").toLowerCase();
      const phone = String(r?.phone || "");

      return (
        name.includes(normalizedSearch) ||
        email.includes(normalizedSearch) ||
        phone.includes(search)
      );
    }
  );

  const statusClasses = {
    approved: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <DashboardLayout>
      <h1 className="page-title">All Users</h1>
      <p className="page-subtitle">
        {activeSection === "receivers"
          ? `${receivers.length} receivers`
          : `${donors.length} donors`}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setActiveSection("receivers")}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            activeSection === "receivers"
              ? "bg-brand-500 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Receivers ({receivers.length})
        </button>
        <button
          onClick={() => setActiveSection("donors")}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            activeSection === "donors"
              ? "bg-brand-500 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Donors ({donors.length})
        </button>
      </div>

      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or phone..."
          className="input-field pl-9"
        />
      </div>

      {loading ? <Spinner /> : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Phone</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Joined</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((r) => (
                  <tr key={r._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{r.name || "-"}</td>
                    <td className="px-4 py-3 text-gray-500 text-sm">{r.email || "-"}</td>
                    <td className="px-4 py-3 text-gray-500 text-sm hidden md:table-cell">{r.phone || "-"}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs hidden lg:table-cell">{timeAgo(r.createdAt) || "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                          statusClasses[r.verificationStatus] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {r.verificationStatus || "approved"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDelete(r._id, r.name)}
                        disabled={deletingId === r._id}
                        className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-md border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={12} />
                        {deletingId === r._id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-gray-400 py-10">
                      {activeSection === "receivers"
                        ? "No receivers found"
                        : "No donors found"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
