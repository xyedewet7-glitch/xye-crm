import Link from "next/link";
import { UserPlus, KanbanSquare, CheckSquare, StickyNote, Activity } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DealStageBadge } from "@/components/deals/deal-stage-badge";
import { formatDateTime } from "@/lib/utils";
import type { ActivityItem } from "@/lib/data/dashboard";

const TYPE_ICON = {
  customer_created: UserPlus,
  deal_created: KanbanSquare,
  task_created: CheckSquare,
  note_created: StickyNote,
};

function describe(item: ActivityItem): string {
  switch (item.type) {
    case "customer_created":
      return `${item.customerName} was added as a customer`;
    case "deal_created":
      return `Deal "${item.title}" created${item.customerName ? ` for ${item.customerName}` : ""}`;
    case "task_created":
      return `Task "${item.title}" created${item.customerName ? ` for ${item.customerName}` : ""}`;
    case "note_created":
      return `Note logged${item.customerName ? ` for ${item.customerName}` : ""}`;
  }
}

function linkFor(item: ActivityItem): string | null {
  if (!item.customerId) return null;
  if (item.type === "customer_created") return `/customers/${item.customerId}`;
  if (item.type === "deal_created") return `/customers/${item.customerId}#deal-${item.id}`;
  if (item.type === "task_created") return `/customers/${item.customerId}#task-${item.id}`;
  return `/customers/${item.customerId}#note-${item.id}`;
}

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="Nothing yet"
            description="New customers, deals, tasks, and notes will show up here as you add them."
          />
        ) : (
          <ul className="space-y-4">
            {items.map((item) => {
              const Icon = TYPE_ICON[item.type];
              const href = linkFor(item);
              const body = (
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink-700 dark:text-ink-200">
                      {describe(item)}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <p className="figures text-xs text-ink-400">
                        {formatDateTime(item.created_at)}
                      </p>
                      {item.type === "deal_created" && <DealStageBadge stage={item.stage} />}
                    </div>
                  </div>
                </div>
              );

              return (
                <li key={`${item.type}-${item.id}`}>
                  {href ? (
                    <Link
                      href={href}
                      className="-m-1.5 block rounded-lg p-1.5 transition-colors hover:bg-ink-50 dark:hover:bg-ink-800/50"
                    >
                      {body}
                    </Link>
                  ) : (
                    body
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
