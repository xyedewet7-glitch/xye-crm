import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCustomerDetail } from "@/lib/data/customers";
import { CustomerInfoCard } from "@/components/customers/customer-info-card";
import { CustomerDetailActions } from "@/components/customers/customer-detail-actions";
import { CustomerNotesPanel } from "@/components/customers/customer-notes-panel";
import { CustomerTasksPanel } from "@/components/customers/customer-tasks-panel";
import { CustomerCallsPanel } from "@/components/sales/customer-calls-panel";
import { CustomerDealsPanel } from "@/components/customers/customer-deals-panel";
import { NoteScrollHandler } from "@/components/customers/note-scroll-handler";
import { CustomerAIActions } from "@/components/ai/customer-ai-actions";

export const dynamic = "force-dynamic";

interface CustomerDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: CustomerDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const detail = await getCustomerDetail(supabase, id);
  return { title: detail ? `${detail.customer.name} — Northdesk` : "Customer — Northdesk" };
}

export default async function CustomerDetailPage({
  params,
}: CustomerDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const detail = await getCustomerDetail(supabase, id);

  if (!detail) {
    notFound();
  }

  const { customer, notes, tasks, deals } = detail;

  return (
    <div className="space-y-5">
      <NoteScrollHandler />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/customers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to customers
        </Link>
        <CustomerDetailActions customer={customer} />
      </div>

      <div className="rounded-xl border border-ink-100 bg-paper-card p-4 shadow-card dark:border-ink-800 dark:bg-ink-800/50">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-400">
          AI actions
        </p>
        <CustomerAIActions customerId={customer.id} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <CustomerInfoCard customer={customer} />
        </div>
        <div className="space-y-5 lg:col-span-2">
          <CustomerCallsPanel customerId={customer.id} />
          <CustomerDealsPanel deals={deals} />
          <CustomerTasksPanel tasks={tasks} />
          <CustomerNotesPanel notes={notes} />
        </div>
      </div>
    </div>
  );
}
