"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { NAV_ITEMS } from "@/components/layout/nav-items";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  fullName: string | null;
  companyName: string | null;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Northdesk "N" mark, matching the profile logo. */
function Mark() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 font-display text-sm font-bold text-white">
      N
    </div>
  );
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  fullName,
  companyName,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop: slim floating icon rail */}
      <aside className="glass hidden w-16 shrink-0 flex-col items-center rounded-2xl py-3 lg:flex">
        <Mark />
        <nav className="mt-5 flex flex-1 flex-col items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl transition-colors",
                  active
                    ? "bg-brand-500 text-white"
                    : "text-ink-500 hover:bg-white/60 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-white/10 dark:hover:text-white"
                )}
              >
                <item.icon className="h-[18px] w-[18px]" />
              </Link>
            );
          })}
        </nav>
        <div
          title={fullName || "Your account"}
          className="figures flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-xs font-semibold text-ink-700 dark:bg-white/10 dark:text-white"
        >
          {getInitials(fullName)}
        </div>
      </aside>

      {/* Mobile drawer with labels */}
      <div
        className={cn(
          "fixed inset-0 z-40 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <div
          className={cn(
            "absolute inset-0 bg-ink-950/50 transition-opacity duration-200",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={onCloseMobile}
          aria-hidden
        />
        <div
          className={cn(
            "app-backdrop absolute inset-y-0 left-0 w-64 transition-transform duration-200 ease-out",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="glass flex h-full flex-col">
            <div className="flex h-16 items-center gap-2 px-4">
              <Mark />
              <span className="font-display text-base font-semibold text-ink-900 dark:text-white">
                Northdesk
              </span>
              <button
                onClick={onCloseMobile}
                className="ml-auto rounded-lg p-1.5 text-ink-400 hover:bg-white/10 hover:text-ink-900 dark:hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 scrollbar-thin">
              {NAV_ITEMS.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-brand-500 text-white"
                        : "text-ink-600 hover:bg-white/60 dark:text-ink-300 dark:hover:bg-white/10 dark:hover:text-white"
                    )}
                  >
                    <item.icon className="h-[18px] w-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4">
              <p className="truncate text-sm font-medium text-ink-900 dark:text-white">
                {fullName || "Your account"}
              </p>
              <p className="truncate text-xs text-ink-400">
                {companyName || "Workspace"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
