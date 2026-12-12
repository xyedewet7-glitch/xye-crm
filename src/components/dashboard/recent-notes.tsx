import Link from "next/link";
import { NotebookPen, ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { stripMarkdownLite } from "@/lib/markdown";
import { formatDateTime } from "@/lib/utils";
import type { DashboardStats } from "@/lib/data/dashboard";

export function RecentNotes({ notes }: { notes: DashboardStats["recentNotes"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent notes</CardTitle>
        <Link
          href="/notes"
          className="flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600"
        >
          View all <ArrowUpRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent>
        {notes.length === 0 ? (
          <EmptyState
            icon={NotebookPen}
            title="No notes yet"
            description="Notes you log against customers will show up here in chronological order."
          />
        ) : (
          <ul className="space-y-4">
            {notes.map((note) => {
              const preview = stripMarkdownLite(note.content);
              const content = (
                <>
                  <p className="line-clamp-2 text-sm text-ink-700 dark:text-ink-200">
                    {preview}
                  </p>
                  <p className="mt-1 text-xs text-ink-400">
                    {note.customer_name ? `${note.customer_name} · ` : ""}
                    {formatDateTime(note.created_at)}
                  </p>
                </>
              );

              return (
                <li
                  key={note.id}
                  className="border-l-2 border-brand-200 pl-3.5 dark:border-brand-800"
                >
                  {note.customer_id ? (
                    <Link
                      href={`/customers/${note.customer_id}#note-${note.id}`}
                      className="block rounded-md -m-1 p-1 transition-colors hover:bg-ink-50 dark:hover:bg-ink-800/60"
                    >
                      {content}
                    </Link>
                  ) : (
                    content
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
