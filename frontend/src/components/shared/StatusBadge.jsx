const map = {
  available: "bg-green-100 text-green-700",
  booked:    "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  collected: "bg-gray-100 text-gray-600",
  expired:   "bg-red-100 text-red-600",
  pending:   "bg-yellow-100 text-yellow-700",
  approved:  "bg-green-100 text-green-700",
  rejected:  "bg-red-100 text-red-600",
  completed: "bg-green-100 text-green-700",
  failed:    "bg-red-100 text-red-600",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${map[status] || "bg-gray-100 text-gray-600"}`}>
      {status?.replace(/_/g, " ")}
    </span>
  );
}