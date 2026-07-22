import { Menu, LogOut, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../notifications/NotificationBell";

export default function Navbar({ onMenuClick }) {
  const { user, logout, role } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const canOpenProfile = role === "donor" || role === "receiver";
  const handleProfileClick = () => {
    if (!canOpenProfile) return;
    navigate(`/${role}/profile`);
  };

  const displayName = user?.name?.trim() || user?.email?.split("@")?.[0] || "User";

  return (
    <header className="h-16 bg-[#fffaf3] border-b border-[#e5d8c7] flex items-center justify-between px-4 lg:px-6 fixed top-0 left-0 right-0 z-30">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-lg hover:bg-[#f4e9db] text-[#5f4a38]">
          <Menu size={20} />
        </button>
        <div className="flex items-center">
          <span className="brand-wordmark text-[#3d2b1f] text-3xl hidden sm:block">NeighborGood</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />
        <div className="flex items-center gap-2">
          {canOpenProfile ? (
            <button
              type="button"
              onClick={handleProfileClick}
              className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center hover:bg-brand-200 transition-colors"
              title="Open profile"
            >
              <User size={15} className="text-brand-700" />
            </button>
          ) : (
            <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center">
              <User size={15} className="text-brand-700" />
            </div>
          )}
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-[#3d2b1f] leading-tight">{displayName}</p>
            <p className="text-[11px] text-[#7b6653] capitalize leading-tight">{role || "user"}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-red-50 text-[#7b6653] hover:text-red-500 transition-colors"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
