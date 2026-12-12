import { DollarSign, Trophy, KanbanSquare, Calculator } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatCardSkeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import type { DealStats } from "@/hooks/use-deals";

export function DealsStats({
  stats,
  isLoading,
}: {
  stats: DealStats | undefined;
  isLoading: boolean;
}) {
  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Total deal value"
        value={formatCurrency(stats.totalValue)}
        icon={DollarSign}
        tone="brand"
        hint="Across every stage"
      />
      <StatCard
        label="Won revenue"
        value={formatCurrency(stats.wonRevenue)}
        icon={Trophy}
        tone="success"
      />
      <StatCard
        label="Open deals"
        value={stats.openDeals.toLocaleString()}
        icon={KanbanSquare}
        tone="amber"
        hint="Not yet won or lost"
      />
      <StatCard
        label="Average deal size"
        value={formatCurrency(stats.avgDealSize)}
        icon={Calculator}
        tone="neutral"
      />
    </div>
  );
}
