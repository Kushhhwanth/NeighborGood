import { useState } from "react";
import Navbar  from "./Navbar";
import Sidebar from "./Sidebar";
import Footer  from "./Footer";

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f4eee4] flex flex-col">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="lg:ml-60 pt-16 flex-1">
        <div className="p-4 lg:p-6 max-w-5xl mx-auto">
          {children}
        </div>
      </main>
      <div className="lg:ml-60">
        <Footer />
      </div>
    </div>
  );
}
