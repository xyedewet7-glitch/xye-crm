"use client";

import * as React from "react";
import { Copy, ExternalLink, Inbox, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ClientPageDialog } from "@/components/client-leads/client-page-dialog";
import { ClientLeadList } from "@/components/client-leads/client-lead-list";
import { useClientPages, type ClientPageWithCounts } from "@/hooks/use-client-leads";
import { leadPageUrl, reportUrl } from "@/lib/client-leads";
import { cn } from "@/lib/utils";

export function ClientLeadsView() {
  const { data: pages, isPending, isError, refetch } = useClientPages();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  /** null: closed. "new": a new page. Otherwise the page being edited. */
  const [editing, setEditing] = React.useState<ClientPageWithCounts | "new" | null>(null);
  const selected = pages?.find((p) => p.id === selectedId) ?? pages?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">Client leads</h1>
          <p className="mt-1 text-sm text-ink-400">A page for each client, and every inquiry it brings in.</p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          New lead page
        </Button>
      </div>

      {isPending ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : isError ? (
        <Card>
          <CardContent className="flex items-center justify-between gap-3 text-sm text-ink-500 dark:text-ink-300">
            Couldn&apos;t load your lead pages.
            <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
          </CardContent>
        </Card>
      ) : !selected ? (
        <Card>
          <EmptyState
            icon={Inbox}
            title="No lead pages yet"
            description="When a client signs up, make their page here and point their ads at it."
          />
        </Card>
      ) : (
        <>
          {pages.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {pages.map((page) => (
                <Button
                  key={page.id}
                  size="sm"
                  variant={page.id === selected.id ? "primary" : "outline"}
                  aria-pressed={page.id === selected.id}
                  onClick={() => setSelectedId(page.id)}
                >
                  {page.business_name}
                  {page.unchecked > 0 && <span className="figures">({page.unchecked} to check)</span>}
                </Button>
              ))}
            </div>
          )}
          <PageSummary page={selected} onEdit={() => setEditing(selected)} />
          <ClientLeadList key={selected.id} page={selected} />
        </>
      )}

      <ClientPageDialog
        open={editing !== null}
        page={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}

function PageSummary({ page, onEdit }: { page: ClientPageWithCounts; onEdit: () => void }) {
  const reached = page.real >= page.goal;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{page.business_name}</CardTitle>
        <div className="flex items-center gap-2">
          {!page.active && <Badge tone="warning">Switched off</Badge>}
          <Button variant="outline" size="sm" onClick={onEdit}>Edit page</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <p className="text-sm text-ink-600 dark:text-ink-300">
            <span className="figures text-2xl font-semibold text-ink-900 dark:text-white">
              {page.real} of {page.goal}
            </span>{" "}
            real inquiries{reached && ". Goal reached"}
          </p>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800"
            role="progressbar"
            aria-label="Real inquiries"
            aria-valuenow={Math.min(page.real, page.goal)}
            aria-valuemin={0}
            aria-valuemax={page.goal}
          >
            <div
              className={cn("h-full rounded-full", reached ? "bg-accent-success" : "bg-brand-500")}
              style={{ width: `${Math.min(100, (100 * page.real) / page.goal)}%` }}
            />
          </div>
        </div>
        <LinkRow label="Lead page, for their ads" url={leadPageUrl(page.slug)} />
        <LinkRow label="Private report, for the client only" url={reportUrl(page.report_token)} />
      </CardContent>
    </Card>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Open the link and copy it from there.");
    }
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink-700 dark:text-ink-200">{label}</p>
        <p className="truncate text-xs text-ink-400">{url.replace("https://www.", "")}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" onClick={copy}>
          <Copy className="h-3.5 w-3.5" />
          Copy
        </Button>
        <Button variant="outline" size="sm" asChild>
          <a href={url} target="_blank" rel="noreferrer">
            <ExternalLink className="h-3.5 w-3.5" />
            Open
          </a>
        </Button>
      </div>
    </div>
  );
}
