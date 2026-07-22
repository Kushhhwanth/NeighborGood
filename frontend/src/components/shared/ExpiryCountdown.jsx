import { useEffect, useState } from "react";
import { countdown } from "../../utils/helpers";

const urgencyStyle = {
  low:     "text-green-600 bg-green-50",
  medium:  "text-yellow-600 bg-yellow-50",
  high:    "text-orange-600 bg-orange-50",
  expired: "text-red-600 bg-red-50",
};

export default function ExpiryCountdown({ expiresAt }) {
  const [info, setInfo] = useState(() => countdown(expiresAt));

  useEffect(() => {
    if (!expiresAt) return;
    const id = setInterval(() => setInfo(countdown(expiresAt)), 60000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (!info) return null;

  return (
    <span className={`inline-block text-xs font-semibold px-2 py-1 rounded-full ${urgencyStyle[info.urgency]}`}>
      ⏱ {info.label}
    </span>
  );
}