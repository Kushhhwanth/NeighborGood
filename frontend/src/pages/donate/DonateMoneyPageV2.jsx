import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import EmptyState from "../../components/shared/EmptyState";
import { getOrganisations } from "../../services/organisation.service";
import { createPaymentSession } from "../../services/payment.service";

const PRESETS = [100, 500, 1000, 2000, 5000];
const formatOrgCategory = (category) =>
  String(category || "").toLowerCase() === "ngo"
    ? "NGO"
    : String(category || "").replaceAll("_", " ");

export default function DonateMoneyPageV2() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const orgId = params.get("orgId");
  const orgName = params.get("orgName");

  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(!orgId);
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState(500);
  const [customAmt, setCustomAmt] = useState("");

  useEffect(() => {
    if (!orgId) {
      getOrganisations()
        .then((r) => setOrgs(r.data || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [orgId]);

  const finalAmount = customAmt ? parseInt(customAmt, 10) : amount;

  const onPay = async () => {
    if (!finalAmount || finalAmount < 1) {
      toast.error("Enter a valid amount");
      return;
    }

    if (!orgId) {
      toast.error("Select an organisation");
      return;
    }

    setPaying(true);
    try {
      const res = await createPaymentSession({
        orgId,
        amount: finalAmount,
      });

      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }

      toast.error("Payment URL missing from server response");
      setPaying(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment failed");
      setPaying(false);
    }
  };

  if (!orgId) {
    return (
      <DashboardLayout>
        <h1 className="page-title">Donate Money</h1>
        <p className="page-subtitle">Choose an approved receiver organisation to support</p>
        {loading ? <Spinner /> : orgs.length === 0 ? (
          <EmptyState
            icon="🏢"
            title="No eligible organisations"
            message="No approved receiver organisations are available right now."
          />
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {orgs.map((org) => (
              <div key={org._id} className="card hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-gray-900 mb-1">{org.name}</h3>
                <p className="text-xs text-gray-500 mb-2">{formatOrgCategory(org.category)}</p>
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{org.description}</p>
                <button
                  onClick={() => navigate(`/donate?orgId=${org._id}&orgName=${encodeURIComponent(org.name)}`)}
                  className="btn-primary w-full text-sm"
                >
                  Donate to {org.name}
                </button>
              </div>
            ))}
          </div>
        )}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <h1 className="page-title">Donate to {orgName || "Organisation"}</h1>
      <p className="page-subtitle">Your donation makes a real difference</p>

      <div className="max-w-md space-y-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Choose amount</h2>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {PRESETS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => { setAmount(a); setCustomAmt(""); }}
                className={`py-2 rounded-lg text-sm font-semibold border-2 transition-all ${
                  amount === a && !customAmt
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                ₹{a.toLocaleString()}
              </button>
            ))}
          </div>
          <input
            type="number"
            placeholder="Or enter custom amount (₹)"
            value={customAmt}
            onChange={(e) => setCustomAmt(e.target.value)}
            className="input-field"
            min={1}
          />
        </div>

        <div className="card">
          <div className="bg-brand-50 border border-brand-100 rounded-lg p-3 mb-4">
            <p className="text-sm text-brand-700">
              Donating <span className="font-bold">₹{(finalAmount || 0).toLocaleString()}</span>
              {orgName ? ` to ${orgName}` : ""}
            </p>
          </div>

          <button type="button" onClick={onPay} disabled={paying || !finalAmount} className="btn-primary w-full">
            {paying ? "Redirecting to Stripe..." : `Pay ₹${(finalAmount || 0).toLocaleString()}`}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
