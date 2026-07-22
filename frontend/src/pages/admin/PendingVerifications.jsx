import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle, XCircle, FileText } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import EmptyState from "../../components/shared/EmptyState";
import { getPendingReceivers, approveReceiver, rejectReceiver } from "../../services/admin.service";
import { getAllOrganisations, updateOrganisation } from "../../services/organisation.service";
import { timeAgo } from "../../utils/helpers";

export default function PendingVerifications() {
  const [receivers, setReceivers] = useState([]);
  const [organisations, setOrganisations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(null);
  const [working, setWorking] = useState(false);
  const [reason, setReason] = useState("");
  const totalPending = receivers.length + organisations.length;

  const load = () => {
    setLoading(true);
    Promise.all([getPendingReceivers(), getAllOrganisations()])
      .then(([receiverRes, organisationRes]) => {
        setReceivers(receiverRes.data || []);
        const pendingOrganisations = (organisationRes.data || []).filter(
          (org) => String(org?.verificationStatus || "").toLowerCase() === "pending"
        );
        setOrganisations(pendingOrganisations);
      })
      .catch(() => toast.error("Failed to load"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleAction = async () => {
    setWorking(true);
    try {
      if (action.entity === "receiver") {
        if (action.decision === "approve") {
          await approveReceiver(action.id);
          toast.success(`${action.name} approved!`);
        } else {
          await rejectReceiver(action.id, reason);
          toast.success(`${action.name} rejected`);
        }
      } else {
        const status = action.decision === "approve" ? "approved" : "rejected";
        await updateOrganisation(action.id, { verificationStatus: status });
        toast.success(`Organisation ${status}`);
      }

      setAction(null);
      setReason("");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    } finally {
      setWorking(false);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="page-title">Pending Verifications</h1>
      <p className="page-subtitle">{totalPending} item(s) awaiting approval</p>

      {loading ? <Spinner /> : totalPending === 0 ? (
        <EmptyState icon="✅" title="All clear!" message="No pending verifications at the moment" />
      ) : (
        <div className="grid gap-6">
          {receivers.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Receiver Accounts</h2>
              <div className="grid gap-4">
                {receivers.map((r) => (
                  <div key={r._id} className="card">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center text-lg font-bold text-brand-600 flex-shrink-0">
                        {r.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900">{r.name}</h3>
                        <p className="text-sm text-gray-500">{r.email}</p>
                        <p className="text-xs text-gray-400 mt-0.5">📞 {r.phone}</p>
                        <p className="text-xs text-gray-400">Registered {timeAgo(r.createdAt)}</p>
                        {r.proofDocument && (
                          <a
                            href={r.proofDocument}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 mt-2 text-xs text-brand-600 hover:underline font-medium"
                          >
                            <FileText size={13} /> View Certificate
                          </a>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button
                          onClick={() =>
                            setAction({
                              entity: "receiver",
                              decision: "approve",
                              id: r._id,
                              name: r.name,
                            })
                          }
                          className="flex items-center gap-1.5 text-sm font-medium text-green-600 hover:bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 transition-colors"
                        >
                          <CheckCircle size={15} /> Approve
                        </button>
                        <button
                          onClick={() =>
                            setAction({
                              entity: "receiver",
                              decision: "reject",
                              id: r._id,
                              name: r.name,
                            })
                          }
                          className="flex items-center gap-1.5 text-sm font-medium text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 transition-colors"
                        >
                          <XCircle size={15} /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {organisations.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Organisation Applications</h2>
              <div className="grid gap-4">
                {organisations.map((org) => (
                  <div key={org._id} className="card">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-lg font-bold text-blue-600 flex-shrink-0">
                        {org.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900">{org.name}</h3>
                        <p className="text-sm text-gray-500">{org.contactEmail}</p>
                        <p className="text-xs text-gray-400 mt-0.5">📞 {org.contactPhone}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{org.address}</p>
                        <p className="text-xs text-gray-400">Applied {timeAgo(org.createdAt)}</p>
                        {org.proofDocument && (
                          <a
                            href={org.proofDocument}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 mt-2 text-xs text-brand-600 hover:underline font-medium"
                          >
                            <FileText size={13} /> View Certificate
                          </a>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button
                          onClick={() =>
                            setAction({
                              entity: "organisation",
                              decision: "approve",
                              id: org._id,
                              name: org.name,
                            })
                          }
                          className="flex items-center gap-1.5 text-sm font-medium text-green-600 hover:bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 transition-colors"
                        >
                          <CheckCircle size={15} /> Approve
                        </button>
                        <button
                          onClick={() =>
                            setAction({
                              entity: "organisation",
                              decision: "reject",
                              id: org._id,
                              name: org.name,
                            })
                          }
                          className="flex items-center gap-1.5 text-sm font-medium text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 transition-colors"
                        >
                          <XCircle size={15} /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {action && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {action.decision === "approve" ? "Approve" : "Reject"} {action.name}?
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {action.entity === "receiver"
                ? action.decision === "approve"
                  ? "They will receive an email and can immediately book donations."
                  : "Their account will be deleted. Optionally provide a reason."
                : action.decision === "approve"
                  ? "This organisation will be enabled for money donations."
                  : "This organisation will be marked as rejected and deactivated."}
            </p>
            {action.entity === "receiver" && action.decision === "reject" && (
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Reason for rejection (optional)"
                className="input-field mb-4 resize-none"
              />
            )}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setAction(null);
                  setReason("");
                }}
                className="btn-secondary flex-1"
                disabled={working}
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={working}
                className={`flex-1 ${action.decision === "approve" ? "btn-primary" : "btn-danger"}`}
              >
                {working ? "Please wait..." : action.decision === "approve" ? "Approve" : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
