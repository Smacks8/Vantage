"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Globe2,
  Menu,
  X,
  LogOut,
  HelpCircle,
  PiggyBank,
  Repeat,
  BarChart3,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/budgets", label: "Budgets", icon: PiggyBank },
  { href: "/recurring", label: "Recurring", icon: Repeat },
  { href: "/accounts", label: "Accounts", icon: Wallet },
];

export type SidebarUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

export function Sidebar({ user }: { user: SidebarUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const NavLinks = (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-brand-soft text-brand"
                : "text-ink-soft hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <Icon size={18} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const Brand = (
    <div className="flex items-center gap-2.5 px-1.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-glow">
        <Globe2 size={20} />
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold text-ink">Vantage</div>
        <div className="text-xs text-ink-faint">USD · INR tracker</div>
      </div>
    </div>
  );

  const Footer = (
    <div className="flex flex-col gap-1 border-t border-border pt-3">
      <button
        className="btn-ghost w-full justify-start"
        onClick={() => window.dispatchEvent(new Event("open-onboarding"))}
      >
        <HelpCircle size={18} /> Take the tour
      </button>
      <ThemeToggle />
      <div className="mt-1 flex items-center gap-2.5 rounded-xl px-1.5 py-2">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt=""
            className="h-8 w-8 rounded-full"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
            {(user.name || user.email || "U").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-xs font-medium text-ink">
            {user.name || "Signed in"}
          </div>
          <div className="truncate text-xs text-ink-faint">{user.email}</div>
        </div>
        <button
          className="btn-ghost px-2"
          onClick={() => signOut({ callbackUrl: "/login" })}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-border bg-surface/80 px-4 py-3 backdrop-blur lg:hidden">
        {Brand}
        <button
          className="btn-ghost px-2.5"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>
      <div className="h-14 lg:hidden" />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col justify-between border-r border-border bg-surface px-3 py-5 lg:flex">
        <div className="flex flex-col gap-6">
          {Brand}
          {NavLinks}
        </div>
        {Footer}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col justify-between border-r border-border bg-surface px-3 py-5">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                {Brand}
                <button
                  className="btn-ghost px-2.5"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>
              {NavLinks}
            </div>
            {Footer}
          </aside>
        </div>
      )}
    </>
  );
}
