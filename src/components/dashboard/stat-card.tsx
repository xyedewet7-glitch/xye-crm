import * as React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "brand",
  hint,
  highlight = false,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  tone?: "brand" | "success" | "amber" | "neutral";
  hint?: string;
  /** Solid dark card that stands out from the glass ones. */
  highlight?: boolean;
}) {
  const toneClasses = {
    brand: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
    success:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
    neutral: "bg-ink-100 text-ink-600 dark:bg-white/10 dark:text-ink-200",
  } as const;

  return (
    <Card
      className={cn(
        "p-5 transition-transform duration-200 hover:-translate-y-1",
        highlight &&
          "border-ink-900 bg-ink-950 text-white dark:border-white/10 dark:bg-black/60"
      )}
    >
      <div className="flex items-start justify-between">
        <p
          className={cn(
            "text-sm font-medium",
            highlight ? "text-ink-300" : "text-ink-400"
          )}
        >
          {label}
        </p>
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg",
            highlight ? "bg-white/10 text-white" : toneClasses[tone]
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p
        className={cn(
          "figures mt-3 text-2xl font-semibold",
          highlight ? "text-white" : "text-ink-900 dark:text-white"
        )}
      >
        {value}
      </p>
      {hint && (
        <p
          className={cn(
            "mt-1.5 text-xs",
            highlight ? "text-ink-300" : "text-ink-400"
          )}
        >
          {hint}
        </p>
      )}
    </Card>
  );
}
