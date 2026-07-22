import { useState, useRef, useEffect } from "react";
import { Bell } from "lucide-react";
import { useNotifications } from "../../context/NotificationContext";
import { markRead, markAllRead } from "../../services/notification.service";
import { timeAgo } from "../../utils/helpers";

export default function NotificationBell() {
  const { notifications, unreadCount, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleMarkRead = async (id) => {
    await markRead(id);
    refresh();
  };

  const handleMarkAll = async () => {
    await markAllRead();
    refresh();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg hover:bg-[#f4e9db] transition-colors"
      >
        <Bell size={20} className="text-[#6b5544]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-[#fffaf3] rounded-xl shadow-lg border border-[#e5d8c7] z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5d8c7]">
            <span className="font-semibold text-[#3d2b1f] text-sm">Notifications</span>
            {unreadCount > 0 && (
              <button onClick={handleMarkAll} className="text-xs text-brand-700 hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-[#efe2d3]">
            {notifications.length === 0 ? (
              <p className="text-center text-sm text-[#9a836f] py-8">No notifications yet</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  onClick={() => !n.isRead && handleMarkRead(n._id)}
                  className={`px-4 py-3 cursor-pointer hover:bg-[#f7ecde] transition-colors ${!n.isRead ? "bg-brand-50 border-l-2 border-brand-500" : ""}`}
                >
                  <p className={`text-xs leading-snug ${n.isRead ? "text-[#6b5544]" : "text-[#3d2b1f] font-medium"}`}>
                    {n.message}
                  </p>
                  <p className="text-[11px] text-[#9a836f] mt-1">{timeAgo(n.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
