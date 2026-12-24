"use client";

import { PhoneCall } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useCustomerCalls } from "@/hooks/use-calls";
import { CALL_OUTCOME_LABEL } from "@/lib/sales";
import { cn, formatDateTime } from "@/lib/utils";

const POSITIVE = new Set(["qualified", "interested", "meeting_booked"]);

export function CustomerCallsPanel({ customerId }: { customerId: string }) {
  const { data: calls = [], isLoading } = useCustomerCalls(customerId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Calls ({calls.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-ink-400">Loading…</p>
        ) : calls.length === 0 ? (
          <EmptyState icon={PhoneCall} title="No calls yet" description="Calls you log will show here." />
        ) : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-800">
            {calls.map((call) => (
              <li key={call.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      POSITIVE.has(call.outcome)
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : call.outcome === "not_interested" || call.outcome === "do_not_call"
                          ? "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                          : "bg-ink-100 text-ink-600 dark:bg-white/10 dark:text-ink-200"
                    )}
                  >
                    {CALL_OUTCOME_LABEL[call.outcome]}
                  </span>
                  <span className="figures text-xs text-ink-400">{formatDateTime(call.called_at)}</span>
                </div>
                {call.objection && (
                  <p className="mt-1.5 text-sm text-ink-600 dark:text-ink-300">
                    <span className="font-medium">Objection:</span> {call.objection}
                  </p>
                )}
                {call.notes && <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{call.notes}</p>}
                {call.callback_at && (
                  <p className="mt-1 text-xs text-amber-600 dark:text-amber-300">
                    Callback {formatDateTime(call.callback_at)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
