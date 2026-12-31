"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { UserMenu } from "@/components/layout/user-menu";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

export function Topbar({
  onOpenMobile,
  fullName,
  email,
}: {
  onOpenMobile: () => void;
  fullName: string | null;
  email: string | null;
}) {
  const pathname = usePathname();

  return (
    <header className="glass sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 px-3 lg:rounded-2xl">
      <button
        onClick={onOpenMobile}
        className="rounded-lg p-2 text-ink-500 hover:bg-white/60 dark:text-ink-300 dark:hover:bg-white/10 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <span className="font-display text-base font-semibold text-ink-900 dark:text-white lg:hidden">
        Northdesk
      </span>

      {/* Pill tabs */}
      <nav className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-thin md:flex [&>:first-child]:ml-auto [&>:last-child]:mr-auto">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white text-ink-900 shadow-soft dark:bg-white/15 dark:text-white"
                  : "text-ink-500 hover:text-ink-900 dark:text-ink-300 dark:hover:text-white"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex-1 md:hidden" />
      <UserMenu fullName={fullName} email={email} />
    </header>
  );
}
