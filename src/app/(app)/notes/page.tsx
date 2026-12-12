import type { Metadata } from "next";
import { Suspense } from "react";
import { NotesView } from "@/components/notes/notes-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Notes — Northdesk" };

export default function NotesPage() {
  return (
    <Suspense fallback={<NotesPageFallback />}>
      <NotesView />
    </Suspense>
  );
}

function NotesPageFallback() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-7 w-28" />
      <Skeleton className="h-10 w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}
