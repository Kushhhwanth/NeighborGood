import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { verifyPaymentSession } from "../../services/payment.service";
import Spinner from "../../components/shared/Spinner";

export default function PaymentSuccess() {
  const [params]  = useSearchParams();
  const sessionId = params.get("session_id");
  const [status,  setStatus] = useState("verifying");

  useEffect(() => {
    if (!sessionId) {
      setStatus("error");
      return;
    }

    verifyPaymentSession(sessionId)
      .then((res) => {
        setStatus(res.data?.status === "success" ? "success" : "error");
      })
      .catch(() => setStatus("error"));
  }, [sessionId]);

  if (status === "verifying") return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <Spinner />
      <p className="text-gray-500 mt-3 text-sm">Verifying your payment...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 to-white flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        {status === "success" ? (
          <>
            <div className="text-6xl mb-4">🎉</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Thank you!</h1>
            <p className="text-gray-500 mb-6">Your donation has been received and verified. You're making a real difference in your community!</p>
          </>
        ) : (
          <>
            <div className="text-6xl mb-4">❌</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification failed</h1>
            <p className="text-gray-500 mb-6">We couldn't verify your payment. Please contact support if money was deducted.</p>
          </>
        )}
        <Link to="/donor/dashboard" className="btn-primary inline-block">Go to Dashboard</Link>
      </div>
    </div>
  );
}
