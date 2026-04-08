"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABELS } from "@/types";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/opportunities": "Opportunities",
  "/admin": "Admin Panel",
};

export default function Header() {
  const pathname = usePathname();
  const { user } = useAuth();

  const title =
    PAGE_TITLES[pathname] ||
    (pathname.startsWith("/opportunities/") ? "Opportunity Details" : "Pixellot Pipeline");

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
      {user && (
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-pixellot-blue">
            {ROLE_LABELS[user.role]}
          </span>
        </div>
      )}
    </header>
  );
}
