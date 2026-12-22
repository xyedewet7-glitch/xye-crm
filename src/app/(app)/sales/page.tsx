import type { Metadata } from "next";
import Link from "next/link";
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  Percent,
  MessageSquare,
  CalendarCheck,
  TrendingUp,
  AlarmClock,
  Trophy,
  Repeat,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { CancelBookingButton } from "@/components/sales/cancel-booking-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate, todayDateString } from "@/lib/utils";
import {
  PIPELINE_STAGES,
  PIPELINE_STAGE_LABEL,
  SERVICES,
  SERVICE_LABEL,
} from "@/lib/sales";
import type { SalesPeriodRow } from "@/lib/types/database.types";

export const metadata: Metadata = { title: "Sales — Northdesk" };
export const dynamic = "force-dynamic";

const pct = (v: number | null | undefined) => (v == null ? "—" : `${v}%`);

function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function callTime(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString("en-IE", {
    weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone,
  });
}

export default async function SalesPage() {
  const supabase = await createClient();
  const today = todayDateString();

  const [dash, followUps, leads, bookings] = await Promise.all([
    supabase.rpc("sales_dashboard", { tz: "Europe/Dublin" }),
    supabase
      .from("tasks")
      .select("id, title, due_date, customer_id")
      .eq("completed", false)
      .not("due_date", "is", null)
      .lte("due_date", addDays(today, 7))
      .order("due_date", { ascending: true })
      .limit(30),
    supabase.from("customers").select("pipeline_stage, service_interest"),
    supabase
      .from("bookings")
      .select("id, starts_at, visitor_tz, topic, customer_id, task_id")
      .eq("status", "booked")
      .gte("starts_at", new Date(Date.now() - 60 * 60_000).toISOString())
      .order("starts_at", { ascending: true })
      .limit(20),
  ]);

  if (dash.error) throw dash.error;
  const s = dash.data;

  const taskRows = followUps.data ?? [];
  const booked = bookings.data ?? [];
  const ids = [...new Set([...taskRows, ...booked].map((t) => t.customer_id).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data } = await supabase.from("customers").select("id, name").in("id", ids);
    data?.forEach((c) => names.set(c.id, c.name));
  }
  const overdue = taskRows.filter((t) => t.due_date! < today);
  const upcoming = taskRows.filter((t) => t.due_date! >= today);

  const stageCounts = new Map<string, number>();
  const serviceCounts = new Map<string, number>();
  (leads.data ?? []).forEach((c) => {
    stageCounts.set(c.pipeline_stage, (stageCounts.get(c.pipeline_stage) ?? 0) + 1);
    c.service_interest?.forEach((sv) => serviceCounts.set(sv, (serviceCounts.get(sv) ?? 0) + 1));
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">Sales</h1>
        <p className="mt-1 text-sm text-ink-400">Calls, pipeline and follow-ups at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Calls today" value={String(s.calls_today)} icon={Phone} highlight />
        <StatCard label="Calls this week" value={String(s.calls_this_week)} icon={PhoneCall} />
        <StatCard label="Pickups" value={String(s.pickups)} icon={PhoneIncoming} tone="neutral" />
        <StatCard label="Pickup rate" value={pct(s.pickup_rate)} icon={Percent} tone="neutral" />
        <StatCard
          label="Qualified conversations"
          value={String(s.qualified_conversations)}
          icon={MessageSquare}
          tone="success"
        />
        <StatCard label="Meetings booked" value={String(s.meetings_booked)} icon={CalendarCheck} tone="success" />
        <StatCard
          label="Meeting conversion"
          value={pct(s.meeting_conversion_rate)}
          icon={TrendingUp}
          tone="success"
          hint={`Of pickups · ${pct(s.calls_to_meetings_rate)} of all calls`}
        />
        <StatCard
          label="Follow-ups due"
          value={String(s.follow_ups_due)}
          icon={AlarmClock}
          tone="amber"
          hint={`${s.follow_ups_overdue} overdue · ${s.follow_ups_upcoming} next 7 days`}
        />
        <StatCard
          label="Deals won"
          value={String(s.deals_won)}
          icon={Trophy}
          tone="amber"
          hint={`${formatCurrency(s.won_revenue)} revenue`}
        />
        <StatCard label="MRR" value={formatCurrency(s.mrr)} icon={Repeat} tone="success" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Booked calls ({booked.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {booked.length === 0 ? (
            <p className="text-sm text-ink-400">No calls booked on the website yet.</p>
          ) : (
            <ul className="divide-y divide-ink-100 dark:divide-ink-800">
              {booked.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <Link href={`/customers/${b.customer_id}`} className="font-medium text-ink-900 hover:text-brand-600 dark:text-white">
                      {names.get(b.customer_id) ?? "View lead"}
                    </Link>
                    <p className="text-xs text-ink-400">
                      {callTime(b.starts_at, "Europe/Dublin")} your time, {callTime(b.starts_at, b.visitor_tz)} theirs
                    </p>
                  </div>
                  <CancelBookingButton id={b.id} taskId={b.task_id} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FollowUpList title={`Overdue follow-ups (${overdue.length})`} rows={overdue} names={names} tone="overdue" />
        <FollowUpList title={`Upcoming follow-ups (${upcoming.length})`} rows={upcoming} names={names} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PeriodTable title="Weekly report" rows={s.weekly} />
        <PeriodTable title="Monthly report" rows={s.monthly} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Most common objections</CardTitle>
          </CardHeader>
          <CardContent>
            {s.top_objections.length === 0 ? (
              <Empty />
            ) : (
              <ul className="space-y-2">
                {s.top_objections.map((o) => (
                  <li key={o.objection} className="flex justify-between text-sm">
                    <span className="text-ink-600 dark:text-ink-300">{o.objection}</span>
                    <span className="figures font-medium text-ink-900 dark:text-white">{o.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Best-performing industries</CardTitle>
          </CardHeader>
          <CardContent>
            {s.industries.length === 0 ? (
              <Empty />
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-ink-400">
                  <tr>
                    <th className="pb-2 font-semibold">Industry</th>
                    <th className="pb-2 text-right font-semibold">Calls</th>
                    <th className="pb-2 text-right font-semibold">Meetings</th>
                    <th className="pb-2 text-right font-semibold">Rate</th>
                  </tr>
                </thead>
                <tbody className="figures text-ink-600 dark:text-ink-300">
                  {s.industries.map((i) => (
                    <tr key={i.industry}>
                      <td className="py-1 capitalize">{i.industry}</td>
                      <td className="py-1 text-right">{i.calls}</td>
                      <td className="py-1 text-right">{i.meetings}</td>
                      <td className="py-1 text-right">{i.meeting_rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pipeline &amp; services</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <CountList
              items={PIPELINE_STAGES.map((st) => [PIPELINE_STAGE_LABEL[st], stageCounts.get(st) ?? 0])}
            />
            <div className="border-t border-ink-100 pt-4 dark:border-ink-800">
              <CountList items={SERVICES.map((sv) => [SERVICE_LABEL[sv], serviceCounts.get(sv) ?? 0])} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-ink-400">No data yet — log some calls.</p>;
}

function CountList({ items }: { items: [string, number][] }) {
  return (
    <ul className="space-y-1.5">
      {items.map(([label, count]) => (
        <li key={label} className="flex justify-between text-sm">
          <span className="text-ink-600 dark:text-ink-300">{label}</span>
          <span className="figures font-medium text-ink-900 dark:text-white">{count}</span>
        </li>
      ))}
    </ul>
  );
}

function PeriodTable({ title, rows }: { title: string; rows: SalesPeriodRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0 ? (
          <Empty />
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-400">
              <tr>
                <th className="pb-2 font-semibold">Period</th>
                <th className="pb-2 text-right font-semibold">Calls</th>
                <th className="pb-2 text-right font-semibold">Pickups</th>
                <th className="pb-2 text-right font-semibold">Qualified</th>
                <th className="pb-2 text-right font-semibold">Meetings</th>
              </tr>
            </thead>
            <tbody className="figures text-ink-600 dark:text-ink-300">
              {[...rows].reverse().map((r) => (
                <tr key={r.period}>
                  <td className="py-1">{r.period}</td>
                  <td className="py-1 text-right">{r.calls}</td>
                  <td className="py-1 text-right">{r.pickups}</td>
                  <td className="py-1 text-right">{r.qualified}</td>
                  <td className="py-1 text-right">{r.meetings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

function FollowUpList({
  title,
  rows,
  names,
  tone,
}: {
  title: string;
  rows: { id: string; title: string; due_date: string | null; customer_id: string | null }[];
  names: Map<string, string>;
  tone?: "overdue";
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <Link href="/tasks" className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300">
          All tasks
        </Link>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-ink-400">Nothing here.</p>
        ) : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-800">
            {rows.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink-900 dark:text-white">{t.title}</p>
                  {t.customer_id && (
                    <Link href={`/customers/${t.customer_id}`} className="text-xs text-ink-400 hover:text-brand-600">
                      {names.get(t.customer_id) ?? "View lead"}
                    </Link>
                  )}
                </div>
                <span
                  className={
                    tone === "overdue"
                      ? "figures shrink-0 text-xs font-medium text-accent-danger"
                      : "figures shrink-0 text-xs text-ink-400"
                  }
                >
                  {formatDate(t.due_date)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
