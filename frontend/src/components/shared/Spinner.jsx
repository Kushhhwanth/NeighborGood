export default function Spinner({ fullPage = false, size = "md" }) {
  const sizes = { sm: "w-5 h-5", md: "w-8 h-8", lg: "w-12 h-12" };
  const ring = (
    <div className={`${sizes[size]} border-4 border-brand-500 border-t-transparent rounded-full animate-spin`} />
  );
  if (fullPage) return (
    <div className="fixed inset-0 flex items-center justify-center bg-white/80 z-50">{ring}</div>
  );
  return <div className="flex justify-center py-10">{ring}</div>;
}