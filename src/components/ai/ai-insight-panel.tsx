"use client";

import * as React from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AIMarkdown } from "@/components/ai/ai-markdown";
import { AIActionCard } from "@/components/ai/ai-action-card";
import { useAIGenerate, type GenerationKind } from "@/hooks/use-ai";
import type { AIPageContext } from "@/lib/ai/context";

/**
 * Inline AI panel used on the Deals and Tasks pages. Like the dashboard
 * widget it's opt-in rather than auto-firing, so browsing a page never
 * silently costs an API call.
 */
export function AIInsightPanel({
  kind,
  pageContext,
  prompt,
  title,
  emptyLabel,
  buttonLabel,
}: {
  kind: GenerationKind;
  pageContext: AIPageContext;
  prompt: string;
  title: string;
  emptyLabel: string;
  buttonLabel: string;
}) {
  const { generate, isLoading, result, setResult } = useAIGenerate();

  async function run() {
    setResult(null);
    await generate(kind, pageContext, prompt);
  }

  return (
    <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4 dark:border-brand-900/40 dark:bg-brand-900/10">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-800 dark:text-ink-100">
          <Sparkles className="h-4 w-4 text-brand-500" />
          {title}
        </p>
        {result ? (
          <button
            onClick={run}
            disabled={isLoading}
            className="flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw className={isLoading ? "h-3 w-3 animate-spin" : "h-3 w-3"} />
            Refresh
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-10/12" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
      ) : result ? (
        <div className="mt-3 space-y-3">
          <AIMarkdown content={result.text} />
          {result.toolCalls.map((call) => (
            <AIActionCard key={call.id} toolCall={call} />
          ))}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-500 dark:text-ink-400">{emptyLabel}</p>
          <Button size="sm" onClick={run}>
            <Sparkles className="h-3.5 w-3.5" />
            {buttonLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
