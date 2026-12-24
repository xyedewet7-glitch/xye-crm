"use client";

import * as React from "react";
import { Phone, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogCallDialog } from "@/components/sales/log-call-dialog";
import { telHref } from "@/lib/sales";
import { cn } from "@/lib/utils";

interface CallButtonProps {
  customerId: string;
  customerName: string;
  phone: string | null;
  /** "icon" for table rows, "full" for the profile card. */
  variant?: "icon" | "full";
  /** They asked not to be called, so there is nothing to dial. */
  doNotCall?: boolean;
}

/**
 * Opens the native phone app via tel: and, at the same time, opens the
 * "Log call" dialog so it is waiting when you come back to the CRM.
 */
export function CallButton({ customerId, customerName, phone, variant = "full", doNotCall = false }: CallButtonProps) {
  const [open, setOpen] = React.useState(false);

  if (doNotCall) {
    return variant === "full" ? (
      <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300">
        Do not call. They asked us not to ring again.
      </p>
    ) : null;
  }

  return (
    <>
      {phone ? (
        variant === "icon" ? (
          <a
            href={telHref(phone)}
            onClick={() => setOpen(true)}
            aria-label={`Call ${customerName}`}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-600 transition-colors hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-500/15"
            )}
          >
            <Phone className="h-4 w-4" />
          </a>
        ) : (
          <div className="flex gap-2">
            <Button asChild className="flex-1">
              <a href={telHref(phone)} onClick={() => setOpen(true)}>
                <Phone className="h-4 w-4" />
                Call
              </a>
            </Button>
            <Button variant="outline" onClick={() => setOpen(true)}>
              <PhoneCall className="h-4 w-4" />
              Log call
            </Button>
          </div>
        )
      ) : variant === "full" ? (
        <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
          <PhoneCall className="h-4 w-4" />
          Log call
        </Button>
      ) : null}

      <LogCallDialog
        open={open}
        onClose={() => setOpen(false)}
        customerId={customerId}
        customerName={customerName}
      />
    </>
  );
}
