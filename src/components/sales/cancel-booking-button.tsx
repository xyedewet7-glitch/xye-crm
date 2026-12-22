"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { createClient } from "@/lib/supabase/client";

/** Frees the time on the website. It does not email the other person. */
export function CancelBookingButton({ id, taskId }: { id: string; taskId: string | null }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  async function cancel() {
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    if (!error && taskId) await supabase.from("tasks").update({ completed: true }).eq("id", taskId);
    setSaving(false);
    if (error) {
      toast.error("Couldn't cancel the call. Please try again.");
      return;
    }
    setOpen(false);
    toast.success("Call cancelled. Remember to tell them.");
    router.refresh();
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Cancel call
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={cancel}
        loading={saving}
        title="Cancel this call?"
        description="The time opens up on your website again. They won't be told, so message them yourself."
        confirmLabel="Cancel call"
        cancelLabel="Keep it"
      />
    </>
  );
}
