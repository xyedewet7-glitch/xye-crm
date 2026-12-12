import type { Metadata } from "next";
import { Suspense } from "react";
import { DealsView } from "@/components/deals/deals-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Deals — Northdesk" };

export default function DealsPage() {
  return (
    <Suspense fallback={<DealsPageFallback />}>
      <DealsView />
    </Suspense>
  );
}

function DealsPageFallback() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-7 w-32" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="flex gap-4 overflow-x-auto">
        <Skeleton className="h-96 w-72 shrink-0" />
        <Skeleton className="h-96 w-72 shrink-0" />
        <Skeleton className="h-96 w-72 shrink-0" />
      </div>
    </div>
  );
}
