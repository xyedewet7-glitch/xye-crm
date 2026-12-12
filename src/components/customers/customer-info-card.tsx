import { Mail, Phone, Building2, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CustomerStatusBadge } from "@/components/customers/customer-status-badge";
import { formatDate, getInitials } from "@/lib/utils";
import type { Customer } from "@/lib/types/database.types";

export function CustomerInfoCard({ customer }: { customer: Customer }) {
  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            {getInitials(customer.name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold text-ink-900 dark:text-white">
              {customer.name}
            </h2>
            <div className="mt-1">
              <CustomerStatusBadge status={customer.status} />
            </div>
          </div>
        </div>

        <dl className="space-y-3 border-t border-ink-100 pt-4 dark:border-ink-800">
          <div className="flex items-center gap-3 text-sm">
            <Building2 className="h-4 w-4 shrink-0 text-ink-300" />
            <dt className="sr-only">Company</dt>
            <dd className="text-ink-600 dark:text-ink-300">
              {customer.company || "No company on file"}
            </dd>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Mail className="h-4 w-4 shrink-0 text-ink-300" />
            <dt className="sr-only">Email</dt>
            <dd className="text-ink-600 dark:text-ink-300">
              {customer.email ? (
                <a href={`mailto:${customer.email}`} className="hover:text-brand-600">
                  {customer.email}
                </a>
              ) : (
                "No email on file"
              )}
            </dd>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Phone className="h-4 w-4 shrink-0 text-ink-300" />
            <dt className="sr-only">Phone</dt>
            <dd className="text-ink-600 dark:text-ink-300">
              {customer.phone ? (
                <a href={`tel:${customer.phone}`} className="hover:text-brand-600">
                  {customer.phone}
                </a>
              ) : (
                "No phone on file"
              )}
            </dd>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Calendar className="h-4 w-4 shrink-0 text-ink-300" />
            <dt className="sr-only">Customer since</dt>
            <dd className="text-ink-600 dark:text-ink-300">
              Customer since {formatDate(customer.created_at)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
