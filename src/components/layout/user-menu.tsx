"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { ChevronDown, LogOut, Moon, Sun, Monitor, Settings } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/lib/supabase/actions";
import { cn, getInitials } from "@/lib/utils";

export function UserMenu({
  fullName,
  email,
}: {
  fullName: string | null;
  email: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();

  React.useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const themeOptions = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ] as const;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg py-1.5 pl-1.5 pr-2.5 transition-colors hover:bg-ink-100 dark:hover:bg-ink-800"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 figures text-[11px] font-semibold text-white">
          {getInitials(fullName)}
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-ink-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-xl border border-ink-100 bg-white p-1.5 shadow-popover animate-fade-in dark:border-ink-800 dark:bg-ink-900">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium text-ink-900 dark:text-white">
              {fullName || "Your account"}
            </p>
            <p className="truncate text-xs text-ink-400">{email}</p>
          </div>
          <div className="my-1 h-px bg-ink-100 dark:bg-ink-800" />

          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-600 hover:bg-ink-50 dark:text-ink-200 dark:hover:bg-ink-800"
          >
            <Settings className="h-4 w-4" /> Settings
          </Link>

          <div className="my-1 h-px bg-ink-100 dark:bg-ink-800" />
          <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-ink-400">
            Theme
          </p>
          <div className="grid grid-cols-3 gap-1 px-1.5 pb-1.5">
            {themeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors",
                  theme === opt.value
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200"
                    : "text-ink-400 hover:bg-ink-50 dark:hover:bg-ink-800"
                )}
              >
                <opt.icon className="h-4 w-4" />
                {opt.label}
              </button>
            ))}
          </div>

          <div className="my-1 h-px bg-ink-100 dark:bg-ink-800" />
          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-accent-danger hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
