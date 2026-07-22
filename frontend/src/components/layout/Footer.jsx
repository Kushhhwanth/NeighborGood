export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#e5d8c7] bg-[#fffaf3] font-sans">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7b6653]">
        <p>
          &copy; {year} <span className="brand-wordmark">NeighborGood</span>. All rights reserved.
        </p>
        <p>Made to connect donors and receivers with care.</p>
      </div>
    </footer>
  );
}
