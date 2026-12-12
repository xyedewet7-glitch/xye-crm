"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertOctagon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production this is where an error-reporting call would go.
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      icon={AlertOctagon}
      title="Something went wrong"
      description="This page hit an unexpected error. Your data is safe — try again, or head back to the dashboard."
      className="mt-12"
      action={
        <div className="flex gap-3">
          <Button onClick={reset}>Try again</Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      }
    />
  );
}
