import type { createClient } from "@/lib/supabase/server";
import { todayDateString, formatCurrency, getTaskUrgency } from "@/lib/utils";
import { stripMarkdownLite } from "@/lib/markdown";
import type { Customer, Deal, Task, Note } from "@/lib/types/database.types";

type TypedSupabaseClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Builds the CRM context that gets injected into every AI request.
 *
 * SECURITY: every query here uses the request-scoped Supabase server client,
 * which carries the signed-in user's session. Row Level Security therefore
 * restricts all reads to that user's own rows — the AI physically cannot see
 * another user's data, because the database won't return it. There is no
 * service-role key anywhere in this path.
 */

// Caps keep the prompt (and therefore cost) bounded on large accounts.
const MAX_CUSTOMERS = 100;
const MAX_DEALS = 100;
const MAX_TASKS = 100;
const MAX_NOTES = 50;

export type AIPageContext =
  | { scope: "dashboard" }
  | { scope: "customer"; customerId: string }
  | { scope: "deal"; dealId: string }
  | { scope: "tasks" }
  | { scope: "deals" }
  | { scope: "general" };

function line(...parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" | ");
}

function describeTask(task: Task, customerName?: string | null) {
  const urgency = getTaskUrgency(task.due_date, task.completed);
  return line(
    `- ${task.title}`,
    customerName ? `customer: ${customerName}` : null,
    task.due_date ? `due: ${task.due_date}` : "no due date",
    `status: ${task.completed ? "completed" : urgency}`
  );
}

function describeDeal(deal: Deal, customerName?: string | null) {
  return line(
    `- ${deal.title}`,
    customerName ? `customer: ${customerName}` : null,
    `value: ${formatCurrency(deal.value)}`,
    `stage: ${deal.stage}`,
    `created: ${deal.created_at.slice(0, 10)}`
  );
}

function describeNote(note: Note, customerName?: string | null) {
  const preview = stripMarkdownLite(note.content).slice(0, 400);
  return line(
    `- [${note.created_at.slice(0, 10)}]`,
    customerName ? `${customerName}:` : null,
    preview
  );
}

function describeCustomer(c: Customer) {
  return line(
    `- ${c.name}`,
    c.company ? `company: ${c.company}` : null,
    c.email ? `email: ${c.email}` : null,
    c.phone ? `phone: ${c.phone}` : null,
    `stage: ${c.pipeline_stage}`,
    c.call_reason ? `reason to call: ${c.call_reason}` : null,
    `status: ${c.status ?? "unknown"}`,
    `since: ${c.created_at.slice(0, 10)}`
  );
}

/** Full-account snapshot — used for the dashboard, the tasks/deals pages,
 * and general chat questions like "what should I focus on today?" */
async function buildWorkspaceContext(supabase: TypedSupabaseClient) {
  const [customersRes, dealsRes, tasksRes, notesRes] = await Promise.all([
    supabase.from("customers").select("*").order("created_at", { ascending: false }).limit(MAX_CUSTOMERS),
    supabase.from("deals").select("*").order("created_at", { ascending: false }).limit(MAX_DEALS),
    supabase.from("tasks").select("*").order("due_date", { ascending: true, nullsFirst: false }).limit(MAX_TASKS),
    supabase.from("notes").select("*").order("created_at", { ascending: false }).limit(MAX_NOTES),
  ]);

  const customers = customersRes.data ?? [];
  const deals = dealsRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const notes = notesRes.data ?? [];
  const nameById = new Map(customers.map((c) => [c.id, c.name]));

  const today = todayDateString();
  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const wonValue = deals.filter((d) => d.stage === "won").reduce((s, d) => s + (d.value ?? 0), 0);
  const openValue = openDeals.reduce((s, d) => s + (d.value ?? 0), 0);
  const overdue = tasks.filter((t) => !t.completed && t.due_date && t.due_date < today);
  const dueToday = tasks.filter((t) => !t.completed && t.due_date === today);
  const pending = tasks.filter((t) => !t.completed);

  return `## Workspace snapshot (today is ${today})

Totals: ${customers.length} customers | ${deals.length} deals (${openDeals.length} open) | ${pending.length} pending tasks (${overdue.length} overdue, ${dueToday.length} due today)
Won revenue: ${formatCurrency(wonValue)} | Open pipeline value: ${formatCurrency(openValue)}

### Customers
${customers.map(describeCustomer).join("\n") || "(none)"}

### Deals
${deals.map((d) => describeDeal(d, nameById.get(d.customer_id ?? ""))).join("\n") || "(none)"}

### Tasks
${tasks.map((t) => describeTask(t, nameById.get(t.customer_id ?? ""))).join("\n") || "(none)"}

### Recent notes
${notes.map((n) => describeNote(n, nameById.get(n.customer_id ?? ""))).join("\n") || "(none)"}`;
}

/** Deep-dive on one customer: their record plus every linked deal, task,
 * and note. Powers the ✨ buttons on the customer detail page. */
async function buildCustomerContext(
  supabase: TypedSupabaseClient,
  customerId: string
): Promise<string | null> {
  const { data: customer } = await supabase
    .from("customers")
    .select("*")
    .eq("id", customerId)
    .maybeSingle();

  // RLS returns nothing for someone else's customer — treat as not found.
  if (!customer) return null;

  const [dealsRes, tasksRes, notesRes] = await Promise.all([
    supabase.from("deals").select("*").eq("customer_id", customerId).order("created_at", { ascending: false }),
    supabase.from("tasks").select("*").eq("customer_id", customerId).order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("notes").select("*").eq("customer_id", customerId).order("created_at", { ascending: false }),
  ]);

  const deals = dealsRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const notes = notesRes.data ?? [];
  const openValue = deals
    .filter((d) => d.stage !== "won" && d.stage !== "lost")
    .reduce((s, d) => s + (d.value ?? 0), 0);

  return `## Customer in focus (today is ${todayDateString()})

Name: ${customer.name}
Company: ${customer.company ?? "—"}
Email: ${customer.email ?? "—"}
Phone: ${customer.phone ?? "—"}
Status: ${customer.status ?? "unknown"}
Customer since: ${customer.created_at.slice(0, 10)}
Customer ID (use this for any tool calls): ${customer.id}
Open pipeline with this customer: ${formatCurrency(openValue)}

### Their deals (${deals.length})
${deals.map((d) => describeDeal(d)).join("\n") || "(none)"}

### Their tasks (${tasks.length})
${tasks.map((t) => describeTask(t)).join("\n") || "(none)"}

### Their notes, newest first (${notes.length})
${notes.map((n) => describeNote(n)).join("\n") || "(none)"}`;
}

/** One deal plus its customer and that customer's surrounding activity. */
async function buildDealContext(
  supabase: TypedSupabaseClient,
  dealId: string
): Promise<string | null> {
  const { data: deal } = await supabase
    .from("deals")
    .select("*")
    .eq("id", dealId)
    .maybeSingle();

  if (!deal) return null;

  const customerContext = deal.customer_id
    ? await buildCustomerContext(supabase, deal.customer_id)
    : null;

  return `## Deal in focus (today is ${todayDateString()})

Title: ${deal.title}
Value: ${formatCurrency(deal.value)}
Stage: ${deal.stage}
Created: ${deal.created_at.slice(0, 10)}
Deal ID (use this for any tool calls): ${deal.id}

${customerContext ?? "(this deal has no linked customer)"}`;
}

/**
 * Resolves the right context for wherever the user currently is in the CRM.
 * Falls back to the workspace snapshot so the AI is never context-blind.
 */
export async function buildContext(
  supabase: TypedSupabaseClient,
  pageContext: AIPageContext
): Promise<string> {
  if (pageContext.scope === "customer") {
    const ctx = await buildCustomerContext(supabase, pageContext.customerId);
    if (ctx) return ctx;
  }

  if (pageContext.scope === "deal") {
    const ctx = await buildDealContext(supabase, pageContext.dealId);
    if (ctx) return ctx;
  }

  return buildWorkspaceContext(supabase);
}
