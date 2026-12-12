"use client";

import Link from "next/link";
import { MoreHorizontal, StickyNote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { stripMarkdownLite } from "@/lib/markdown";
import { cn, formatDateTime, getInitials } from "@/lib/utils";
import type { Note } from "@/lib/types/database.types";
import type { CustomerOption } from "@/hooks/use-customers";

interface NotesListProps {
  notes: Note[];
  customersById: Map<string, CustomerOption>;
  isLoading: boolean;
  isError: boolean;
  hasActiveFilters: boolean;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onAddNote: () => void;
}

function NoteCardSkeleton() {
  return (
    <Card className="p-4">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-3.5 w-full" />
      <Skeleton className="mt-2 h-3.5 w-4/5" />
      <Skeleton className="mt-2 h-3.5 w-2/3" />
      <Skeleton className="mt-4 h-3 w-32" />
    </Card>
  );
}

export function NotesList({
  notes,
  customersById,
  isLoading,
  isError,
  hasActiveFilters,
  onEdit,
  onDelete,
  onAddNote,
}: NotesListProps) {
  if (isError) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={StickyNote}
          title="Couldn't load notes"
          description="Something went wrong fetching your notes. Try refreshing the page."
        />
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <NoteCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <Card className="p-5">
        <EmptyState
          icon={StickyNote}
          title={hasActiveFilters ? "No matching notes" : "No notes yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search or filters."
              : "Log your first note against a customer."
          }
          action={!hasActiveFilters && <Button onClick={onAddNote}>Add note</Button>}
        />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {notes.map((note) => {
        const customer = customersById.get(note.customer_id ?? "");
        const preview = stripMarkdownLite(note.content);

        return (
          <Card key={note.id} className="flex flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              {customer ? (
                <Link
                  href={`/customers/${customer.id}#note-${note.id}`}
                  className="flex min-w-0 items-center gap-2 hover:text-brand-600"
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                    {getInitials(customer.name)}
                  </div>
                  <span className="truncate text-sm font-medium text-ink-800 dark:text-ink-100">
                    {customer.name}
                  </span>
                </Link>
              ) : (
                <span className="text-sm text-ink-400">No customer</span>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="shrink-0 rounded-md p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-600 dark:hover:bg-ink-700"
                    aria-label="Note actions"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {customer && (
                    <DropdownMenuItem asChild>
                      <Link href={`/customers/${customer.id}#note-${note.id}`}>
                        View customer
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => onEdit(note)}>Edit</DropdownMenuItem>
                  <DropdownMenuItem danger onSelect={() => onDelete(note)}>
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <p
              className={cn(
                "mt-3 line-clamp-4 flex-1 text-sm text-ink-600 dark:text-ink-300"
              )}
            >
              {preview}
            </p>

            <p className="figures mt-3 text-xs text-ink-400">
              {formatDateTime(note.created_at)}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
