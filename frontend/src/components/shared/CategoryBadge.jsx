import { getCategoryInfo } from "../../utils/helpers";

export default function CategoryBadge({ category }) {
  const { icon, label } = getCategoryInfo(category);
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
      {icon} {label}
    </span>
  );
}