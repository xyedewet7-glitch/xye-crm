import { StickyNote } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CopyDraftButton } from "@/components/customers/copy-draft-button";
import { MarkdownContent } from "@/components/notes/markdown-content";
import { formatDateTime } from "@/lib/utils";
import type { Note } from "@/lib/types/database.types";

export function CustomerNotesPanel({ notes }: { notes: Note[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notes ({notes.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {notes.length === 0 ? (
          <EmptyState
            icon={StickyNote}
            title="No notes yet"
            description="Notes logged for this customer will appear here."
          />
        ) : (
          <ul className="space-y-4">
            {notes.map((note) => (
              <li
                key={note.id}
                id={`note-${note.id}`}
                className="scroll-mt-24 rounded-lg border-l-2 border-brand-200 pl-3.5 transition-colors dark:border-brand-800"
              >
                <MarkdownContent
                  text={note.content}
                  className="text-sm text-ink-700 dark:text-ink-200"
                />
                <div className="mt-1.5 flex items-center gap-3">
                  <p className="figures text-xs text-ink-400">{formatDateTime(note.created_at)}</p>
                  {note.content.startsWith("**Draft:") && <CopyDraftButton content={note.content} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
