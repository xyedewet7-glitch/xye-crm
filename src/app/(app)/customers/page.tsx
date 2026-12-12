import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomersView } from "@/components/customers/customers-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Customers — Northdesk" };

export default function CustomersPage() {
  return (
    <Suspense fallback={<CustomersPageFallback />}>
      <CustomersView />
    </Suspense>
  );
}

function CustomersPageFallback() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
