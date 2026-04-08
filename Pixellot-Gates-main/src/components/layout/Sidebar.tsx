"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn, getInitials } from "@/lib/utils";
import Image from "next/image";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  LogOut,
  ChevronRight,
  Upload,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Opportunities", href: "/opportunities", icon: Briefcase },
  { label: "Admin Panel", href: "/admin", icon: Users, roles: ["ADMIN", "SUPER_ADMIN"] },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.role)
  );

  return (
    <div className="flex flex-col h-full bg-pixellot-navy w-64 min-h-screen">
      {/* Logo */}
      <div className="flex flex-col px-5 py-4 border-b border-white/10">
        <Image
          src="/pixellot-logo-white.svg"
          alt="Pixellot"
          width={148}
          height={33}
          priority
        />
        <p className="text-blue-300 text-xs mt-1 ml-0.5">Pipeline</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group",
                isActive
                  ? "bg-pixellot-blue text-white shadow-md"
                  : "text-blue-200 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive ? "text-white" : "text-blue-300 group-hover:text-white")} />
              <span className="flex-1">{item.label}</span>
              {isActive && <ChevronRight className="w-4 h-4 opacity-60" />}
            </Link>
          );
        })}

        {user.role === "SUPER_ADMIN" && (
          <div className="pt-2 border-t border-white/10 mt-2">
            <p className="text-xs text-blue-400 px-3 py-1 font-medium uppercase tracking-wider">Super Admin</p>
            <Link
              href="/admin?tab=upload"
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group mt-1",
                "text-blue-200 hover:bg-white/10 hover:text-white"
              )}
            >
              <Upload className="w-5 h-5 flex-shrink-0 text-blue-300 group-hover:text-white" />
              <span className="flex-1">Upload Data</span>
            </Link>
          </div>
        )}
      </nav>

      {/* User profile */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg">
          <div className="flex items-center justify-center w-8 h-8 bg-pixellot-blue rounded-full text-white text-xs font-bold flex-shrink-0">
            {getInitials(user.name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{user.name}</p>
            <p className="text-blue-300 text-xs truncate">{user.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-blue-200 hover:bg-white/10 hover:text-white transition-all duration-150 mt-1"
        >
          <LogOut className="w-5 h-5" />
          Sign out
        </button>
      </div>
    </div>
  );
}
