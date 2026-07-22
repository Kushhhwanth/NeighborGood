import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import EmptyState from "../../components/shared/EmptyState";
import { getMyReceivedPayments } from "../../services/payment.service";
import { timeAgo } from "../../utils/helpers";

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export default function ReceivedDonations() {
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [applicationStatus, setApplicationStatus] = useState("none");
  const [canReceiveMoneyDonations, setCanReceiveMoneyDonations] = useState(false);

  useEffect(() => {
    getMyReceivedPayments()
      .then((res) => {
        setPayments(res.data?.payments || []);
        setTotalEarnings(res.data?.totalEarnings || 0);
        setApplicationStatus(res.data?.applicationStatus || "none");
        setCanReceiveMoneyDonations(Boolean(res.data?.canReceiveMoneyDonations));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const shouldShowApplyPrompt =
    !loading && !canReceiveMoneyDonations && payments.length === 0;

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="page-title">Donations Received</h1>
        <p className="page-subtitle">
          {canReceiveMoneyDonations
            ? "Money received to your receiver/organisation account"
            : "Apply as an organisation to receive new money donations"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-2xl font-bold text-brand-600">
            {loading ? "-" : formatAmount(totalEarnings)}
          </p>
          <p className="text-sm text-gray-500 mt-1">Total Received</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-gray-700">{loading ? "-" : payments.length}</p>
          <p className="text-sm text-gray-500 mt-1">Donation Payments</p>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : shouldShowApplyPrompt ? (
        <div className="card border border-yellow-200 bg-yellow-50">
          <h2 className="font-semibold text-yellow-800 mb-2">Apply as Organisation</h2>
          <p className="text-sm text-yellow-700 mb-4">
            Money donations are enabled only for receivers with an approved organisation profile.
            {applicationStatus === "pending" ? " Your application is pending admin approval." : ""}
          </p>
          {applicationStatus !== "pending" && (
            <Link to="/receiver/apply" className="btn-primary text-sm inline-block">
              Apply as Organisation
            </Link>
          )}
        </div>
      ) : payments.length === 0 ? (
        <EmptyState
          icon="💸"
          title="No money donations yet"
          message="Once donors send money to your account, it will appear here."
        />
      ) : (
        <div className="grid gap-3">
          {payments.map((payment) => (
            <div key={payment._id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900">
                    {payment.receiverType === "Organisation"
                      ? payment.receiver?.name || "Organisation"
                      : "Receiver Account"}
                  </p>
                  <p className="text-sm text-gray-500">
                    From {payment.donor?.name || "Donor"}
                    {payment.donor?.email ? ` (${payment.donor.email})` : ""}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {payment.donation?.title ? `For: ${payment.donation.title}` : "General contribution"}
                  </p>
                  <p className="text-xs text-gray-400">{timeAgo(payment.createdAt) || "-"}</p>
                </div>
                <p className="text-lg font-bold text-brand-600">{formatAmount(payment.amount)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
