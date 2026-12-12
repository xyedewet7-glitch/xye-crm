import type { Metadata } from "next";
import { Suspense } from "react";
import { TasksView } from "@/components/tasks/tasks-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Tasks — Northdesk" };

export default function TasksPage() {
  return (
    <Suspense fallback={<TasksPageFallback />}>
      <TasksView />
    </Suspense>
  );
}

function TasksPageFallback() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-7 w-28" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
