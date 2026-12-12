import type { Metadata } from "next";
import { Users, KanbanSquare, ListTodo, Euro, CalendarClock, AlertTriangle, TrendingUp, Trophy, Target } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getDashboardStats } from "@/lib/data/dashboard";
import { StatCard } from "@/components/dashboard/stat-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentNotes } from "@/components/dashboard/recent-notes";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { LeadsChart } from "@/components/dashboard/leads-chart";
import { TextBackCard } from "@/components/dashboard/text-back-card";
import { PipelineSummary } from "@/components/dashboard/pipeline-summary";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { RecentCustomers } from "@/components/dashboard/recent-customers";
import { UpcomingDeadlines } from "@/components/calendar/upcoming-deadlines";
import { DailySuggestions } from "@/components/ai/daily-suggestions";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard — Northdesk" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const stats = await getDashboardStats(supabase);

  const customersById = new Map(
    Object.entries(stats.customerNames).map(([id, name]) => [id, { id, name }])
  );

  const leadChange =
    stats.leadsLastMonth > 0
      ? Math.round(((stats.leadsThisMonth - stats.leadsLastMonth) / stats.leadsLastMonth) * 100)
      : null;
  const leadHint =
    leadChange === null
      ? `${stats.leadsLastMonth} last month`
      : `${leadChange >= 0 ? "+" : ""}${leadChange}% vs last month (${stats.leadsLastMonth})`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Here&apos;s what&apos;s happening across your pipeline today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Leads this month"
          value={stats.leadsThisMonth.toLocaleString()}
          icon={TrendingUp}
          tone="brand"
          hint={leadHint}
          highlight
        />
        <StatCard
          label="Win rate"
          value={stats.winRate === null ? "—" : `${Math.round(stats.winRate * 100)}%`}
          icon={Target}
          tone="success"
          hint={stats.winRate === null ? "Shows once a deal is won or lost" : "Won out of all closed deals"}
        />
        <StatCard
          label="Average won deal"
          value={stats.avgWonDeal === null ? "—" : formatCurrency(stats.avgWonDeal)}
          icon={Trophy}
          tone="amber"
          hint={stats.avgWonDeal === null ? "Shows once a deal is won" : "Across all won deals"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LeadsChart data={stats.weeklyLeads} />
        </div>
        <TextBackCard />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total customers"
          value={stats.totalCustomers.toLocaleString()}
          icon={Users}
          tone="brand"
        />
        <StatCard
          label="Open deals"
          value={stats.openDeals.toLocaleString()}
          icon={KanbanSquare}
          tone="amber"
          hint="Active in your pipeline"
        />
        <StatCard
          label="Pending tasks"
          value={stats.pendingTasks.toLocaleString()}
          icon={ListTodo}
          tone="neutral"
        />
        <StatCard
          label="Revenue won"
          value={formatCurrency(stats.revenue)}
          icon={Euro}
          tone="success"
          hint="Closed-won deal value"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Tasks due today"
          value={stats.tasksDueToday.toLocaleString()}
          icon={CalendarClock}
          tone="amber"
        />
        <StatCard
          label="Overdue tasks"
          value={stats.overdueTasks.toLocaleString()}
          icon={AlertTriangle}
          tone={stats.overdueTasks > 0 ? "amber" : "neutral"}
          hint={stats.overdueTasks > 0 ? "Needs attention" : "You're all caught up"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueChart data={stats.monthlyRevenue} />
        </div>
        <PipelineSummary summary={stats.pipelineSummary} />
      </div>

      <DailySuggestions />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RecentActivity items={stats.recentActivity} />
        <UpcomingDeadlines
          tasks={stats.upcomingTasks}
          customersById={customersById}
          isLoading={false}
        />
        <RecentCustomers customers={stats.recentCustomers} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <QuickActions />
        </div>
        <div>
          <RecentNotes notes={stats.recentNotes} />
        </div>
      </div>
    </div>
  );
}
