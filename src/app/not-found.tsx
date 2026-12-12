import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper px-6 text-center dark:bg-ink-900">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-900/30 dark:text-brand-300">
        <Compass className="h-5 w-5" />
      </div>
      <div>
        <h1 className="font-display text-lg font-semibold text-ink-900 dark:text-white">
          Page not found
        </h1>
        <p className="mt-1.5 max-w-sm text-sm text-ink-400">
          The page you&apos;re looking for doesn&apos;t exist or may have
          been moved.
        </p>
      </div>
      <Button asChild>
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}
