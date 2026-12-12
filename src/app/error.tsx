"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertOctagon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper px-6 text-center dark:bg-ink-900">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-accent-danger dark:bg-red-900/30">
        <AlertOctagon className="h-5 w-5" />
      </div>
      <div>
        <h1 className="font-display text-lg font-semibold text-ink-900 dark:text-white">
          Something went wrong
        </h1>
        <p className="mt-1.5 max-w-sm text-sm text-ink-400">
          An unexpected error occurred. You can try again, or head back to the
          homepage.
        </p>
      </div>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
