import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type { PipelineStageSummary } from "@/lib/data/dashboard";
import type { DealStage } from "@/lib/types/database.types";

const STAGE_LABEL: Record<DealStage, string> = {
  lead: "Lead",
  contacted: "Contacted",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

const STAGE_DOT: Record<DealStage, string> = {
  lead: "bg-stage-lead",
  contacted: "bg-stage-contacted",
  proposal: "bg-stage-proposal",
  negotiation: "bg-stage-negotiation",
  won: "bg-stage-won",
  lost: "bg-stage-lost",
};

export function PipelineSummary({ summary }: { summary: PipelineStageSummary[] }) {
  const maxValue = Math.max(...summary.map((s) => s.value), 1);
  const totalDeals = summary.reduce((sum, s) => sum + s.count, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pipeline summary</CardTitle>
        <Link
          href="/deals"
          className="text-xs font-medium text-brand-500 hover:text-brand-600"
        >
          View board
        </Link>
      </CardHeader>
      <CardContent>
        {totalDeals === 0 ? (
          <p className="py-6 text-center text-sm text-ink-400">
            No deals yet — add one to see your pipeline here.
          </p>
        ) : (
          <ul className="space-y-3">
            {summary.map((stage) => (
              <li key={stage.stage}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-ink-700 dark:text-ink-200">
                    <span className={cn("h-1.5 w-1.5 rounded-full", STAGE_DOT[stage.stage])} />
                    {STAGE_LABEL[stage.stage]}
                    <span className="figures text-ink-400">({stage.count})</span>
                  </span>
                  <span className="figures font-medium text-ink-500 dark:text-ink-400">
                    {formatCurrency(stage.value)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                  <div
                    className={cn("h-full rounded-full", STAGE_DOT[stage.stage])}
                    style={{ width: `${(stage.value / maxValue) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
