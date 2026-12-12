"use client";

import * as React from "react";
import { Check, X, ListTodo, StickyNote, KanbanSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAIAction } from "@/hooks/use-ai";
import { formatDate } from "@/lib/utils";
import type { AIToolCall } from "@/lib/ai/types";

const ICONS: Record<string, React.ElementType> = {
  create_task: ListTodo,
  create_note: StickyNote,
  update_deal_stage: KanbanSquare,
};

const LABELS: Record<string, string> = {
  create_task: "Create task",
  create_note: "Create note",
  update_deal_stage: "Update deal stage",
};

function describe(toolCall: AIToolCall): React.ReactNode {
  const input = toolCall.input as Record<string, string | undefined>;

  if (toolCall.name === "create_task") {
    return (
      <>
        <p className="text-sm font-medium text-ink-900 dark:text-white">
          {input.title}
        </p>
        {input.due_date && (
          <p className="figures mt-0.5 text-xs text-ink-400">
            Due {formatDate(input.due_date)}
          </p>
        )}
      </>
    );
  }

  if (toolCall.name === "create_note") {
    return (
      <p className="line-clamp-3 text-sm text-ink-700 dark:text-ink-200">
        {input.content}
      </p>
    );
  }

  return (
    <>
      <p className="text-sm font-medium text-ink-900 dark:text-white">
        Move to <span className="capitalize">{input.stage}</span>
      </p>
      {input.reason && (
        <p className="mt-0.5 text-xs text-ink-400">{input.reason}</p>
      )}
    </>
  );
}

/**
 * A single AI-proposed action, shown with explicit Confirm / Dismiss.
 * Nothing is written to the database until the user clicks Confirm.
 */
export function AIActionCard({ toolCall }: { toolCall: AIToolCall }) {
  const { run, pendingId } = useAIAction();
  const [state, setState] = React.useState<"pending" | "done" | "dismissed">(
    "pending"
  );

  const Icon = ICONS[toolCall.name] ?? ListTodo;
  const label = LABELS[toolCall.name] ?? toolCall.name;

  if (state === "dismissed") return null;

  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 dark:border-brand-800/60 dark:bg-brand-900/10">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-300">
            {label}
          </p>
          <div className="mt-1">{describe(toolCall)}</div>

          {state === "done" ? (
            <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" /> Saved to your CRM
            </p>
          ) : (
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                loading={pendingId === toolCall.id}
                onClick={async () => {
                  const ok = await run(toolCall);
                  if (ok) setState("done");
                }}
              >
                <Check className="h-3.5 w-3.5" />
                Confirm
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setState("dismissed")}
              >
                <X className="h-3.5 w-3.5" />
                Dismiss
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
