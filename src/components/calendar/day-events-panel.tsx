import Link from "next/link";
import { CalendarX, KanbanSquare, StickyNote, CheckSquare } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils";
import type { CalendarEvent } from "@/hooks/use-calendar";
import type { CustomerOption } from "@/hooks/use-customers";

const TYPE_ICON = { task: CheckSquare, deal: KanbanSquare, note: StickyNote };
const TYPE_LABEL = { task: "Task due", deal: "Deal created", note: "Note logged" };

export function DayEventsPanel({
  dateLabel,
  events,
  customersById,
}: {
  dateLabel: string;
  events: CalendarEvent[];
  customersById: Map<string, CustomerOption>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{dateLabel}</CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            icon={CalendarX}
            title="Nothing on this day"
            description="Task due dates and customer activity will show up here."
          />
        ) : (
          <ul className="space-y-2.5">
            {events.map((event) => {
              const Icon = TYPE_ICON[event.type];
              const customer = event.customerId
                ? customersById.get(event.customerId)
                : undefined;
              const anchor = customer
                ? `/customers/${customer.id}#${event.type}-${event.id}`
                : null;

              const body = (
                <div className="flex items-start gap-3 rounded-lg border border-ink-100 px-3 py-2.5 transition-colors hover:border-brand-200 hover:bg-brand-50/40 dark:border-ink-800 dark:hover:border-brand-800 dark:hover:bg-brand-900/10">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-800 dark:text-ink-100">
                      {event.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-400">
                      {TYPE_LABEL[event.type]}
                      {customer ? ` · ${customer.name}` : ""}
                      {event.type === "deal" && event.value
                        ? ` · ${formatCurrency(event.value)}`
                        : ""}
                    </p>
                  </div>
                </div>
              );

              return (
                <li key={`${event.type}-${event.id}`}>
                  {anchor ? <Link href={anchor}>{body}</Link> : body}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
