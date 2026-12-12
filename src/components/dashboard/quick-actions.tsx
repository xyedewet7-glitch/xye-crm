import Link from "next/link";
import { UserPlus, KanbanSquare, ListTodo, NotebookPen } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const ACTIONS = [
  {
    label: "Add customer",
    description: "Create a new contact",
    href: "/customers?new=1",
    icon: UserPlus,
  },
  {
    label: "Add deal",
    description: "Start a new pipeline entry",
    href: "/deals?new=1",
    icon: KanbanSquare,
  },
  {
    label: "Add task",
    description: "Set a follow-up reminder",
    href: "/tasks?new=1",
    icon: ListTodo,
  },
  {
    label: "Add note",
    description: "Log a quick update",
    href: "/notes?new=1",
    icon: NotebookPen,
  },
];

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick actions</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        {ACTIONS.map((action) => (
          <Link
            key={action.label}
            href={action.href}
            className="group flex flex-col gap-2.5 rounded-xl border border-ink-100 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/50 dark:border-ink-800 dark:hover:border-brand-700 dark:hover:bg-brand-900/10"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-100 text-ink-500 transition-colors group-hover:bg-brand-500 group-hover:text-white dark:bg-ink-800 dark:text-ink-300">
              <action.icon className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-medium text-ink-900 dark:text-white">
                {action.label}
              </p>
              <p className="mt-0.5 text-xs text-ink-400">{action.description}</p>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
