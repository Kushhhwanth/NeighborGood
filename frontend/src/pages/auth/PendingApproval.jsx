import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { LogOut } from "lucide-react";

export default function PendingApproval() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isOrganisationApplication =
    searchParams.get("type") === "organization";
  const nextStepText = isOrganisationApplication
    ? "You will be able to receive donations"
    : "You can browse and book donations nearby";
  const topIcon = "\u23F3";
  const steps = [
    { icon: "\uD83D\uDCC4", text: "Admin reviews your uploaded certificate" },
    { icon: "\u2705", text: "Your account gets approved" },
    { icon: "\uD83C\uDF89", text: nextStepText },
  ];

  return (
    <div className="auth-page">
      <div className="w-full max-w-md text-center">
        <div className="text-6xl mb-4">{topIcon}</div>
        <h1 className="text-2xl font-bold text-[#3d2b1f] mb-2">Pending Approval</h1>
        <p className="text-[#7b6653] mb-2">Your account is under review by our admin team.</p>
        <p className="text-[#7b6653] text-sm mb-8">
          We'll send you an email once your certificate is verified. This usually takes 24-48 hours.
        </p>

        <div className="card text-left mb-4">
          <h3 className="font-semibold text-[#3d2b1f] mb-3">What happens next?</h3>
          <div className="space-y-3">
            {steps.map(({ icon, text }, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-lg">{icon}</span>
                <p className="text-sm text-[#6b5544]">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="btn-secondary w-full flex items-center justify-center gap-2"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </div>
  );
}
