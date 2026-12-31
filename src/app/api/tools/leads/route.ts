import { fail, requireTeam } from "@/lib/tools/server";

const ACTIONS = { marks: "lead_finder_marks", results: "lead_finder_results", add: "lead_finder_add", callNext: "lead_finder_call_next" } as const;

/** The lead finder's ways into the CRM. The rules live in the database functions. */
export async function POST(request: Request) {
  const { supabase, response } = await requireTeam();
  if (response) return response;
  const b = await request.json().catch(() => null);
  const fn = Object.hasOwn(ACTIONS, b?.action) ? ACTIONS[b.action as keyof typeof ACTIONS] : null;
  if (!fn || !b.p) return fail("Unknown request", 400);
  const { data, error } = await supabase.rpc(fn, { p: b.p });
  return error ? fail("The CRM did not answer. Try again.", 502) : Response.json({ result: data });
}
