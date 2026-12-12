"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, RefreshCw, ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AIMarkdown } from "@/components/ai/ai-markdown";

/**
 * "Today's AI Suggestions" dashboard widget.
 *
 * Deliberately opt-in: it doesn't fire on page load, because every
 * dashboard visit would otherwise cost an API call. The user clicks to
 * generate, and can refresh on demand.
 */
export function DailySuggestions() {
  const [text, setText] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function run() {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/suggestions", { method: "POST" });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Couldn't generate suggestions");
      setText(payload.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't generate suggestions");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-500" />
          Today&apos;s AI Suggestions
        </CardTitle>
        {text && (
          <button
            onClick={run}
            disabled={isLoading}
            className="flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw className={isLoading ? "h-3 w-3 animate-spin" : "h-3 w-3"} />
            Refresh
          </button>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>
        ) : error ? (
          <div className="py-2">
            <p className="text-sm text-ink-500 dark:text-ink-400">{error}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={run}>
              Try again
            </Button>
          </div>
        ) : text ? (
          <>
            <AIMarkdown content={text} />
            <Link
              href="/assistant"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600"
            >
              Ask a follow-up <ArrowUpRight className="h-3 w-3" />
            </Link>
          </>
        ) : (
          <div className="py-4 text-center">
            <p className="text-sm text-ink-400">
              Get a prioritised briefing based on your customers, deals, and
              tasks.
            </p>
            <Button size="sm" className="mt-3" onClick={run}>
              <Sparkles className="h-3.5 w-3.5" />
              Generate suggestions
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
