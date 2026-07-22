import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import EmptyState from "../../components/shared/EmptyState";
import { getMyDonations } from "../../services/donation.service";
import { createPaymentSession } from "../../services/payment.service";

const PRESETS = [100, 500, 1000, 2000, 5000];

export default function DonateMoneyPage() {
  const [params] = useSearchParams();
  const initialDonationId = params.get("donationId");
  const [donations, setDonations] = useState([]);
  const [selectedDonationId, setSelectedDonationId] = useState(initialDonationId || "");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState(500);
  const [customAmt, setCustomAmt] = useState("");

  useEffect(() => {
    getMyDonations()
      .then((r) => {
        const list = (r.data || []).filter(
          (d) => d.receiver && d.receiverType === "Organisation" && d.paymentStatus !== "completed"
        );
        setDonations(list);
        if (!initialDonationId && list[0]?._id) {
          setSelectedDonationId(list[0]._id);
        }
      })
      .catch(() => toast.error("Failed to load donations"))
      .finally(() => setLoading(false));
  }, [initialDonationId]);

  const finalAmount = customAmt ? parseInt(customAmt, 10) : amount;
  const selectedDonation = donations.find((d) => d._id === selectedDonationId);

  const onPay = async () => {
    if (!finalAmount || finalAmount < 1) { toast.error("Enter a valid amount"); return; }
    if (!selectedDonationId) { toast.error("Select a donation"); return; }
    setPaying(true);
    try {
      const res = await createPaymentSession({
        donationId: selectedDonationId,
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

  return (
    <DashboardLayout>
      <h1 className="page-title">Donate Money</h1>
      <p className="page-subtitle">Select one of your organisation-linked donations to pay</p>

      {loading ? <Spinner /> : donations.length === 0 ? (
        <EmptyState
          icon="💳"
          title="No payable donations"
          message="Create a donation linked to an organisation to initiate a payment."
        />
      ) : (
      <div className="max-w-2xl space-y-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Choose donation</h2>
          <div className="space-y-2">
            {donations.map((d) => (
              <button
                key={d._id}
                type="button"
                onClick={() => setSelectedDonationId(d._id)}
                className={`w-full text-left rounded-lg border p-3 transition-colors ${
                  selectedDonationId === d._id
                    ? "border-brand-500 bg-brand-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <p className="font-medium text-gray-900">{d.title}</p>
                <p className="text-xs text-gray-500 capitalize">
                  {d.category} • {d.receiverType}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Choose amount</h2>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {PRESETS.map((a) => (
              <button key={a} type="button" onClick={() => { setAmount(a); setCustomAmt(""); }}
                className={`py-2 rounded-lg text-sm font-semibold border-2 transition-all ${
                  amount === a && !customAmt
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}>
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
              Paying <span className="font-bold">₹{(finalAmount || 0).toLocaleString()}</span>
              {selectedDonation ? ` for "${selectedDonation.title}"` : ""}
            </p>
          </div>

          <button onClick={onPay} disabled={paying || !finalAmount || !selectedDonationId} className="btn-primary w-full">
            {paying ? "Redirecting to Stripe..." : `Pay ₹${(finalAmount || 0).toLocaleString()}`}
          </button>
        </div>
      </div>
      )}
    </DashboardLayout>
  );
}
