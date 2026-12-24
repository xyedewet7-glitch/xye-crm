import { Mail, Phone, Building2, Calendar, Briefcase, Target, MapPin, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CustomerStatusBadge } from "@/components/customers/customer-status-badge";
import { formatDate, getInitials } from "@/lib/utils";
import type { Customer } from "@/lib/types/database.types";
import { CallButton } from "@/components/sales/call-button";
import { SERVICE_LABEL, stageLabel } from "@/lib/sales";

/** Details can come from website forms, so only ever link to real web addresses. */
function isWebLink(value: string | null): value is string {
  return !!value && /^https?:\/\//i.test(value);
}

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

        <CallButton customerId={customer.id} customerName={customer.name} phone={customer.phone} doNotCall={customer.pipeline_stage === "do_not_call"} />

        {customer.call_reason && (
          <div className="rounded-lg bg-brand-50 p-3 text-sm text-ink-700 dark:bg-brand-500/15 dark:text-ink-200">
            <p className="font-medium">Reason to call</p>
            <p className="mt-1">{customer.call_reason}</p>
            {isWebLink(customer.source_url) && (
              <a
                href={customer.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-brand-600 underline dark:text-brand-300"
              >
                Where this came from
              </a>
            )}
          </div>
        )}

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
              {customer.phone && customer.pipeline_stage === "do_not_call" ? (
                customer.phone
              ) : customer.phone ? (
                <a href={`tel:${customer.phone}`} className="hover:text-brand-600">
                  {customer.phone}
                </a>
              ) : (
                "No phone on file"
              )}
            </dd>
          </div>
          {customer.location && (
            <div className="flex items-center gap-3 text-sm">
              <MapPin className="h-4 w-4 shrink-0 text-ink-300" />
              <dt className="sr-only">Location</dt>
              <dd className="text-ink-600 dark:text-ink-300">{customer.location}</dd>
            </div>
          )}
          {customer.website && (
            <div className="flex items-center gap-3 text-sm">
              <Globe className="h-4 w-4 shrink-0 text-ink-300" />
              <dt className="sr-only">Website</dt>
              <dd className="min-w-0 truncate text-ink-600 dark:text-ink-300">
                <a
                  href={isWebLink(customer.website) ? customer.website : `https://${customer.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand-600"
                >
                  {customer.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                </a>
              </dd>
            </div>
          )}
          <div className="flex items-center gap-3 text-sm">
            <Target className="h-4 w-4 shrink-0 text-ink-300" />
            <dt className="sr-only">Pipeline stage</dt>
            <dd className="text-ink-600 dark:text-ink-300">
              {stageLabel(customer.pipeline_stage)}
              {customer.industry && <span className="text-ink-400"> · {customer.industry}</span>}
            </dd>
          </div>
          <div className="flex items-start gap-3 text-sm">
            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-ink-300" />
            <dt className="sr-only">Interested in</dt>
            <dd className="text-ink-600 dark:text-ink-300">
              {customer.service_interest?.length
                ? customer.service_interest.map((s) => SERVICE_LABEL[s] ?? s).join(", ")
                : "No services selected"}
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
