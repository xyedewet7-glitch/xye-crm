import type { createClient } from "@/lib/supabase/server";
import { todayDateString } from "@/lib/utils";
import type { Customer, Deal, DealStage, Task } from "@/lib/types/database.types";

type TypedSupabaseClient = Awaited<ReturnType<typeof createClient>>;

const ALL_STAGES: DealStage[] = [
  "lead",
  "contacted",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

// Deals fetched once per dashboard load, capped as a safety net for very
// large pipelines — mirrors the same pattern used by the Deals Kanban board.
const DEALS_FETCH_LIMIT = 2000;

export interface RecentNoteItem {
  id: string;
  content: string;
  created_at: string;
  customer_id: string | null;
  customer_name: string | null;
}

export interface PipelineStageSummary {
  stage: DealStage;
  count: number;
  value: number;
}

export interface MonthlyRevenuePoint {
  month: string; // short label, e.g. "Mar"
  value: number;
}

export interface WeeklyLeadsPoint {
  week: string; // label, e.g. "3 Nov"
  leads: number;
}

export type ActivityItem =
  | {
      type: "customer_created";
      id: string;
      created_at: string;
      customerId: string;
      customerName: string;
    }
  | {
      type: "deal_created";
      id: string;
      created_at: string;
      customerId: string | null;
      customerName: string | null;
      title: string;
      stage: DealStage;
    }
  | {
      type: "task_created";
      id: string;
      created_at: string;
      customerId: string | null;
      customerName: string | null;
      title: string;
    }
  | {
      type: "note_created";
      id: string;
      created_at: string;
      customerId: string | null;
      customerName: string | null;
      preview: string;
    };

export interface DashboardStats {
  totalCustomers: number;
  openDeals: number;
  pendingTasks: number;
  tasksDueToday: number;
  overdueTasks: number;
  revenue: number;
  recentNotes: RecentNoteItem[];
  pipelineSummary: PipelineStageSummary[];
  monthlyRevenue: MonthlyRevenuePoint[];
  recentCustomers: Customer[];
  upcomingTasks: Pick<Task, "id" | "title" | "due_date" | "customer_id" | "completed">[];
  recentActivity: ActivityItem[];
  /** id -> name, for every customer referenced anywhere on this page (recent
   * customers, notes, deals, tasks) — lets the page build a single lookup
   * map for widgets like UpcomingDeadlines without another round trip. */
  customerNames: Record<string, string>;
  /** New customers (leads) per week, last 12 weeks, oldest first. */
  weeklyLeads: WeeklyLeadsPoint[];
  leadsThisMonth: number;
  leadsLastMonth: number;
  /** won / (won + lost), or null when no deals have closed yet. */
  winRate: number | null;
  /** Average value of won deals, or null when none are won yet. */
  avgWonDeal: number | null;
}

const WEEKS_SHOWN = 12;

function startOfWeek(d: Date) {
  const day = (d.getDay() + 6) % 7; // Monday = 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
}

function lastSixMonthLabels(): { key: string; label: string }[] {
  const months: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(d),
    });
  }
  return months;
}

/**
 * All queries below rely on RLS (auth.uid() = user_id) to scope rows to the
 * signed-in user. Deals are fetched once (not per-metric) and every deal
 * derived stat — open count, won revenue, per-stage pipeline breakdown, and
 * the 6-month revenue trend — is computed from that single result set,
 * trading one slightly larger query for several avoided round trips.
 */
export async function getDashboardStats(
  supabase: TypedSupabaseClient
): Promise<DashboardStats> {
  const today = todayDateString();

  const now = new Date();
  const thisWeekStart = startOfWeek(now);
  const firstWeekStart = new Date(
    thisWeekStart.getFullYear(),
    thisWeekStart.getMonth(),
    thisWeekStart.getDate() - (WEEKS_SHOWN - 1) * 7
  );
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const leadWindowStart =
    firstWeekStart < lastMonthStart ? firstWeekStart : lastMonthStart;

  const [
    customersCountRes,
    dealsRes,
    pendingTasksRes,
    tasksDueTodayRes,
    overdueTasksRes,
    notesRes,
    recentCustomersRes,
    recentTasksRes,
    upcomingTasksRes,
    leadDatesRes,
  ] = await Promise.all([
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase
      .from("deals")
      .select("id, title, customer_id, stage, value, created_at")
      .order("created_at", { ascending: false })
      .limit(DEALS_FETCH_LIMIT),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("completed", false),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("completed", false)
      .eq("due_date", today),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("completed", false)
      .lt("due_date", today),
    supabase
      .from("notes")
      .select("id, content, created_at, customer_id")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("tasks")
      .select("id, title, customer_id, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("tasks")
      .select("id, title, due_date, customer_id, completed")
      .eq("completed", false)
      .not("due_date", "is", null)
      .order("due_date", { ascending: true })
      .limit(5),
    supabase
      .from("customers")
      .select("created_at")
      .gte("created_at", leadWindowStart.toISOString())
      .limit(5000),
  ]);

  const deals = (dealsRes.data ?? []) as Deal[];

  // --- Deal-derived aggregates -----------------------------------------
  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost").length;
  const revenue = deals
    .filter((d) => d.stage === "won")
    .reduce((sum, d) => sum + (d.value ?? 0), 0);

  const pipelineSummary: PipelineStageSummary[] = ALL_STAGES.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage);
    return {
      stage,
      count: stageDeals.length,
      value: stageDeals.reduce((sum, d) => sum + (d.value ?? 0), 0),
    };
  });

  const monthBuckets = lastSixMonthLabels();
  const monthlyRevenue: MonthlyRevenuePoint[] = monthBuckets.map(({ key, label }) => {
    const value = deals
      .filter((d) => d.stage === "won" && d.created_at.startsWith(key))
      .reduce((sum, d) => sum + (d.value ?? 0), 0);
    return { month: label, value };
  });

  // --- Recent notes (with customer names) -------------------------------
  const noteRows = notesRes.data ?? [];
  const recentCustomers = (recentCustomersRes.data ?? []) as Customer[];
  const recentTasks = recentTasksRes.data ?? [];
  const upcomingTasks = upcomingTasksRes.data ?? [];

  // Resolve every customer name needed across notes, recent deals, recent
  // tasks, and upcoming tasks in one shot (recentCustomers already have
  // their own name).
  const namesById = new Map<string, string>(recentCustomers.map((c) => [c.id, c.name]));
  const unresolvedIds = Array.from(
    new Set(
      [
        ...noteRows.map((n) => n.customer_id),
        ...deals.slice(0, 5).map((d) => d.customer_id),
        ...recentTasks.map((t) => t.customer_id),
        ...upcomingTasks.map((t) => t.customer_id),
      ].filter((id): id is string => !!id && !namesById.has(id))
    )
  );

  if (unresolvedIds.length > 0) {
    const { data: extraCustomers } = await supabase
      .from("customers")
      .select("id, name")
      .in("id", unresolvedIds);
    for (const c of extraCustomers ?? []) namesById.set(c.id, c.name);
  }

  const recentNotes: RecentNoteItem[] = noteRows.map((note) => ({
    id: note.id,
    content: note.content,
    created_at: note.created_at,
    customer_id: note.customer_id,
    customer_name: note.customer_id ? namesById.get(note.customer_id) ?? null : null,
  }));

  // --- Unified recent activity feed --------------------------------------
  // Note: there's no dedicated activity/audit-log table, so this reflects
  // record *creation* timestamps across modules — not state changes like a
  // deal moving stage or a task being completed, since that history isn't
  // stored anywhere in the schema.
  const activity: ActivityItem[] = [
    ...recentCustomers.map(
      (c): ActivityItem => ({
        type: "customer_created",
        id: c.id,
        created_at: c.created_at,
        customerId: c.id,
        customerName: c.name,
      })
    ),
    ...deals.slice(0, 5).map(
      (d): ActivityItem => ({
        type: "deal_created",
        id: d.id,
        created_at: d.created_at,
        customerId: d.customer_id,
        customerName: d.customer_id ? namesById.get(d.customer_id) ?? null : null,
        title: d.title,
        stage: d.stage,
      })
    ),
    ...recentTasks.map(
      (t): ActivityItem => ({
        type: "task_created",
        id: t.id,
        created_at: t.created_at,
        customerId: t.customer_id,
        customerName: t.customer_id ? namesById.get(t.customer_id) ?? null : null,
        title: t.title,
      })
    ),
    ...noteRows.map(
      (n): ActivityItem => ({
        type: "note_created",
        id: n.id,
        created_at: n.created_at,
        customerId: n.customer_id,
        customerName: n.customer_id ? namesById.get(n.customer_id) ?? null : null,
        preview: n.content.trim().slice(0, 80),
      })
    ),
  ]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8);

  // --- Lead trend and close rates ---------------------------------------
  const leadDates = (leadDatesRes.data ?? []).map((r) => new Date(r.created_at));
  const weekLabel = new Intl.DateTimeFormat("en-IE", { day: "numeric", month: "short" });
  const weeklyLeads: WeeklyLeadsPoint[] = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const start = new Date(
      firstWeekStart.getFullYear(),
      firstWeekStart.getMonth(),
      firstWeekStart.getDate() + i * 7
    );
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    return {
      week: weekLabel.format(start),
      leads: leadDates.filter((d) => d >= start && d < end).length,
    };
  });
  const leadsThisMonth = leadDates.filter((d) => d >= thisMonthStart).length;
  const leadsLastMonth = leadDates.filter(
    (d) => d >= lastMonthStart && d < thisMonthStart
  ).length;

  const wonDeals = deals.filter((d) => d.stage === "won");
  const lostCount = deals.filter((d) => d.stage === "lost").length;
  const closed = wonDeals.length + lostCount;
  const winRate = closed > 0 ? wonDeals.length / closed : null;
  const avgWonDeal = wonDeals.length > 0 ? revenue / wonDeals.length : null;

  return {
    weeklyLeads,
    leadsThisMonth,
    leadsLastMonth,
    winRate,
    avgWonDeal,
    totalCustomers: customersCountRes.count ?? 0,
    openDeals,
    pendingTasks: pendingTasksRes.count ?? 0,
    tasksDueToday: tasksDueTodayRes.count ?? 0,
    overdueTasks: overdueTasksRes.count ?? 0,
    revenue,
    recentNotes,
    pipelineSummary,
    monthlyRevenue,
    recentCustomers,
    upcomingTasks,
    recentActivity: activity,
    customerNames: Object.fromEntries(namesById),
  };
}
