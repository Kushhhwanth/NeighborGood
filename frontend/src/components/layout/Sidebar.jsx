import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyOrganisationApplication } from "../../services/organisation.service";
import {
  LayoutDashboard, PlusCircle, Package,
  Map, BookOpen, Building2, FilePlus2,
  Users, ShieldCheck, Heart, HandCoins,
} from "lucide-react";

const donorLinks = [
  { to: "/donor/dashboard", icon: LayoutDashboard, label: "Dashboard"     },
  { to: "/donor/post",      icon: PlusCircle,      label: "Post Donation" },
  { to: "/donor/donations", icon: Package,         label: "My Donations"  },
  { to: "/donate",          icon: Heart,           label: "Donate Money"  },
];

const receiverLinks = [
  { to: "/receiver/dashboard",     icon: LayoutDashboard, label: "Dashboard"      },
  { to: "/receiver/browse",        icon: Map,             label: "Browse Nearby"  },
  { to: "/receiver/bookings",      icon: BookOpen,        label: "My Bookings"    },
  { to: "/receiver/donations",     icon: HandCoins,       label: "Donations"      },
  { to: "/receiver/apply",         icon: FilePlus2,       label: "Apply"          },
];

const adminLinks = [
  { to: "/admin/dashboard",     icon: LayoutDashboard, label: "Dashboard"     },
  { to: "/admin/verifications", icon: ShieldCheck,     label: "Verifications" },
  { to: "/admin/users",         icon: Users,           label: "All Users"     },
  { to: "/admin/organisations", icon: Building2,       label: "Organisations" },
];

export default function Sidebar({ open, onClose }) {
  const { role } = useAuth();
  const [hideReceiverApply, setHideReceiverApply] = useState(false);

  useEffect(() => {
    if (role !== "receiver") return;

    const loadReceiverApplication = async () => {
      try {
        const res = await getMyOrganisationApplication();
        const status = res.data?.application?.verificationStatus;
        setHideReceiverApply(status === "approved" || status === "pending");
      } catch {
        setHideReceiverApply(false);
      }
    };

    loadReceiverApplication();
  }, [role]);

  const effectiveReceiverLinks = hideReceiverApply
    ? receiverLinks.filter((link) => link.to !== "/receiver/apply")
    : receiverLinks;

  const links = role === "donor" ? donorLinks
              : role === "receiver" ? effectiveReceiverLinks
              : adminLinks;

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={onClose} />
      )}
      <aside className={`
        fixed top-16 left-0 h-[calc(100vh-4rem)] w-60 bg-[#fffaf3] border-r border-[#e5d8c7] z-40
        flex flex-col transition-transform duration-200
        ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0
      `}>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-[#6b5544] hover:bg-[#f7ecde] hover:text-[#3d2b1f]"
                }`
              }
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
