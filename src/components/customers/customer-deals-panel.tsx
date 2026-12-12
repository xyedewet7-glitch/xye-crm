import { KanbanSquare } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DealStageBadge } from "@/components/deals/deal-stage-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Deal } from "@/lib/types/database.types";

export function CustomerDealsPanel({ deals }: { deals: Deal[] }) {
  const totalValue = deals
    .filter((d) => d.stage !== "lost")
    .reduce((sum, d) => sum + (d.value ?? 0), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Deals ({deals.length})</CardTitle>
        {deals.length > 0 && (
          <span className="figures text-sm font-medium text-ink-500 dark:text-ink-300">
            {formatCurrency(totalValue)}
          </span>
        )}
      </CardHeader>
      <CardContent>
        {deals.length === 0 ? (
          <EmptyState
            icon={KanbanSquare}
            title="No deals yet"
            description="Deals in the pipeline for this customer will appear here."
          />
        ) : (
          <ul className="space-y-2.5">
            {deals.map((deal) => (
              <li
                key={deal.id}
                id={`deal-${deal.id}`}
                className="scroll-mt-24 flex items-center justify-between gap-3 rounded-lg border border-ink-100 px-3.5 py-2.5 transition-colors dark:border-ink-800"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800 dark:text-ink-100">
                    {deal.title}
                  </p>
                  <p className="mt-1 flex items-center gap-2">
                    <DealStageBadge stage={deal.stage} />
                    <span className="text-xs text-ink-400">
                      {formatDate(deal.created_at)}
                    </span>
                  </p>
                </div>
                <span className="figures shrink-0 text-sm font-semibold text-ink-900 dark:text-white">
                  {formatCurrency(deal.value)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
