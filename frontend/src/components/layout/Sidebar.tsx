"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Settings, LogOut, Zap, CreditCard, ChevronRight } from "lucide-react";
import { api, clearAuthCookies } from "@/lib/api";
import { useStore } from "@/store/useStore";
import Image from "next/image";
import Cookies from "js-cookie";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/settings", icon: Settings, label: "Settings" },
  { href: "/dashboard/billing", icon: CreditCard, label: "Billing" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, tokenBalance, logout } = useStore();

  const handleLogout = async () => {
    const refreshToken = Cookies.get("refresh_token");
    if (refreshToken) {
      await api.post("/auth/logout", { refresh_token: refreshToken }).catch(() => {});
    }
    clearAuthCookies();
    logout();
    router.push("/login");
  };

  return (
    <aside className="w-64 min-h-screen bg-dark-800 border-r border-dark-600 flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-dark-600">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/30 flex items-center justify-center">
            <Zap className="w-4 h-4 text-accent" />
          </div>
          <span className="font-bold text-white">SaaS Dashboard</span>
        </div>
      </div>

      {/* Token Balance */}
      <div className="mx-4 mt-4 p-3 rounded-xl bg-accent/10 border border-accent/20">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Token Balance</p>
            <p className="text-xl font-bold text-white">
              {tokenBalance?.balance ?? "—"}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center">
            <Zap className="w-4 h-4 text-accent-glow" />
          </div>
        </div>
        <Link
          href="/dashboard/billing"
          className="mt-2 flex items-center gap-1 text-xs text-accent hover:text-accent-glow transition-colors"
        >
          Buy more tokens <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                active
                  ? "bg-accent/15 text-accent border border-accent/20"
                  : "text-gray-400 hover:bg-dark-600 hover:text-gray-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="p-4 border-t border-dark-600">
        <div className="flex items-center gap-3 mb-3">
          {user?.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt={user.full_name || "User"}
              width={32}
              height={32}
              className="rounded-full"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent text-sm font-bold">
              {user?.full_name?.[0] || user?.email?.[0] || "?"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.full_name || "User"}</p>
            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400
                     hover:bg-red-500/10 hover:text-red-400 transition-all duration-150"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
