"use client";

import * as React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export function AppShell({
  fullName,
  companyName,
  email,
  children,
}: {
  fullName: string | null;
  companyName: string | null;
  email: string | null;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="app-backdrop flex h-screen gap-3 overflow-hidden p-0 lg:p-3">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        fullName={fullName}
        companyName={companyName}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-hidden">
        <Topbar
          onOpenMobile={() => setMobileOpen(true)}
          fullName={fullName}
          email={email}
        />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="mx-auto max-w-7xl px-4 pb-6 pt-2 sm:px-6 lg:px-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
