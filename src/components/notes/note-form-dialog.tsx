"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormField, Select } from "@/components/ui/field";
import { NoteEditor } from "@/components/notes/note-editor";
import { noteFormSchema, type NoteFormInput } from "@/lib/validations/note";
import { useCreateNote, useUpdateNote } from "@/hooks/use-notes";
import { useCustomerOptions } from "@/hooks/use-customers";
import type { Note } from "@/lib/types/database.types";

interface NoteFormDialogProps {
  open: boolean;
  onClose: () => void;
  note?: Note | null;
  defaultCustomerId?: string;
}

export function NoteFormDialog({
  open,
  onClose,
  note,
  defaultCustomerId,
}: NoteFormDialogProps) {
  const isEditing = !!note;
  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const { data: customers, isLoading: customersLoading } = useCustomerOptions();
  const pending = createNote.isPending || updateNote.isPending;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<NoteFormInput>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: {
      customer_id: defaultCustomerId ?? "",
      content: "",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      customer_id: note?.customer_id ?? defaultCustomerId ?? "",
      content: note?.content ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, note]);

  const onSubmit = handleSubmit(async (values) => {
    if (isEditing && note) {
      await updateNote.mutateAsync({ id: note.id, values });
    } else {
      await createNote.mutateAsync(values);
    }
    onClose();
  });

  const noCustomers = !customersLoading && (customers?.length ?? 0) === 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit note" : "Add note"}
      description={
        isEditing ? "Update this note." : "Log an update against a customer."
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField
          label="Customer"
          htmlFor="customer_id"
          error={errors.customer_id?.message}
          hint={noCustomers ? "Add a customer first before creating a note." : undefined}
        >
          <Select
            id="customer_id"
            disabled={customersLoading || noCustomers}
            {...register("customer_id")}
          >
            <option value="">
              {customersLoading ? "Loading customers…" : "Select a customer"}
            </option>
            {customers?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Note" htmlFor="content" error={errors.content?.message}>
          <Controller
            control={control}
            name="content"
            render={({ field }) => (
              <NoteEditor
                id="content"
                value={field.value}
                onChange={field.onChange}
                error={!!errors.content}
              />
            )}
          />
        </FormField>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} disabled={noCustomers}>
            {isEditing ? "Save changes" : "Create note"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
