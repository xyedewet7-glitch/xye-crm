"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useNotes,
  useDeleteNote,
  DEFAULT_NOTES_FILTERS,
  type NoteDatePreset,
} from "@/hooks/use-notes";
import { useCustomerOptions } from "@/hooks/use-customers";
import { NotesToolbar } from "@/components/notes/notes-toolbar";
import { NotesList } from "@/components/notes/notes-list";
import { Pagination } from "@/components/ui/pagination";
import { NoteFormDialog } from "@/components/notes/note-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { stripMarkdownLite } from "@/lib/markdown";
import type { Note } from "@/lib/types/database.types";

export function NotesView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = React.useState("");
  const search = useDebouncedValue(searchInput, 300);
  const [customerId, setCustomerId] = React.useState(
    DEFAULT_NOTES_FILTERS.customerId
  );
  const [datePreset, setDatePreset] = React.useState<NoteDatePreset>(
    DEFAULT_NOTES_FILTERS.datePreset
  );
  const [customFrom, setCustomFrom] = React.useState("");
  const [customTo, setCustomTo] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingNote, setEditingNote] = React.useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = React.useState<Note | null>(null);

  React.useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingNote(null);
      setFormOpen(true);
      router.replace("/notes");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    setPage(1);
  }, [search, customerId, datePreset, customFrom, customTo]);

  const { data: customers = [] } = useCustomerOptions();
  const customersById = React.useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const filters = React.useMemo(
    () => ({
      search,
      customerId,
      datePreset,
      customFrom: customFrom || undefined,
      customTo: customTo || undefined,
      page,
      pageSize: DEFAULT_NOTES_FILTERS.pageSize,
    }),
    [search, customerId, datePreset, customFrom, customTo, page]
  );
  const { data, isLoading, isError } = useNotes(filters);
  const deleteNote = useDeleteNote();

  function handleAdd() {
    setEditingNote(null);
    setFormOpen(true);
  }

  function handleEdit(note: Note) {
    setEditingNote(note);
    setFormOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deletingNote) return;
    await deleteNote.mutateAsync(deletingNote.id);
    setDeletingNote(null);
  }

  const hasActiveFilters =
    search.trim() !== "" || customerId !== "all" || datePreset !== "all";

  const deletePreview = deletingNote ? stripMarkdownLite(deletingNote.content) : "";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          Notes
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Every update you&apos;ve logged, across every customer.
        </p>
      </div>

      <NotesToolbar
        search={searchInput}
        onSearchChange={setSearchInput}
        customerId={customerId}
        onCustomerChange={setCustomerId}
        customers={customers}
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        customFrom={customFrom}
        customTo={customTo}
        onCustomRangeChange={(from, to) => {
          setCustomFrom(from);
          setCustomTo(to);
        }}
        onAddNote={handleAdd}
      />

      <NotesList
        notes={data?.notes ?? []}
        customersById={customersById}
        isLoading={isLoading}
        isError={isError}
        hasActiveFilters={hasActiveFilters}
        onEdit={handleEdit}
        onDelete={setDeletingNote}
        onAddNote={handleAdd}
      />

      {!isLoading && !isError && (data?.total ?? 0) > 0 && (
        <Pagination
          page={page}
          pageSize={DEFAULT_NOTES_FILTERS.pageSize}
          total={data?.total ?? 0}
          onPageChange={setPage}
        />
      )}

      <NoteFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        note={editingNote}
      />

      <ConfirmDialog
        open={!!deletingNote}
        onClose={() => setDeletingNote(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this note?"
        description={
          deletePreview
            ? `"${deletePreview.slice(0, 80)}${deletePreview.length > 80 ? "…" : ""}" will be permanently deleted.`
            : "This will permanently delete the note. This can't be undone."
        }
        loading={deleteNote.isPending}
      />
    </div>
  );
}
