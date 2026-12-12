import { Badge } from "@/components/ui/badge";
import { getTaskUrgency } from "@/lib/utils";

const URGENCY_CONFIG = {
  completed: { label: "Completed", tone: "success" as const },
  overdue: { label: "Overdue", tone: "danger" as const },
  due_today: { label: "Due today", tone: "warning" as const },
  due_this_week: { label: "Due this week", tone: "info" as const },
  upcoming: { label: "Upcoming", tone: "neutral" as const },
  no_date: { label: "No due date", tone: "neutral" as const },
};

export function TaskStatusBadge({
  dueDate,
  completed,
}: {
  dueDate: string | null;
  completed: boolean;
}) {
  const urgency = getTaskUrgency(dueDate, completed);
  const config = URGENCY_CONFIG[urgency];
  return <Badge tone={config.tone}>{config.label}</Badge>;
}
