"use client";

import * as React from "react";
import { Copy, Check, Sparkles } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AIMarkdown } from "@/components/ai/ai-markdown";
import { AIActionCard } from "@/components/ai/ai-action-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AIToolCall } from "@/lib/ai/types";

/** Shared modal for showing a one-shot AI result (summary, email, proposal,
 * extracted tasks) with copy-to-clipboard and any action confirmations. */
export function AIResultDialog({
  open,
  onClose,
  title,
  description,
  isLoading,
  text,
  toolCalls,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  isLoading: boolean;
  text: string | null;
  toolCalls?: AIToolCall[];
}) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  async function copy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (insecure context / permissions) — the
      // text is still on screen to select manually, so fail quietly.
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      maxWidth="max-w-2xl"
    >
      {isLoading ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-ink-400">
            <Sparkles className="h-4 w-4 animate-pulse text-brand-400" />
            Reading this customer&apos;s history…
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ) : (
        <div className="space-y-4">
          {text && <AIMarkdown content={text} />}

          {toolCalls && toolCalls.length > 0 && (
            <div className="space-y-2.5 border-t border-ink-100 pt-4 dark:border-ink-800">
              <p className="text-sm font-medium text-ink-700 dark:text-ink-200">
                Confirm each task to save it to your CRM:
              </p>
              {toolCalls.map((call) => (
                <AIActionCard key={call.id} toolCall={call} />
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-ink-100 pt-4 dark:border-ink-800">
            {text && (
              <Button variant="outline" onClick={copy}>
                {copied ? (
                  <>
                    <Check className="h-4 w-4" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> Copy
                  </>
                )}
              </Button>
            )}
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
