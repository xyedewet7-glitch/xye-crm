import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** Tools whose saved data lives in public.tool_docs. */
export const TOOLS = ["lead-finder", "marketing-desk"] as const;
export type Tool = (typeof TOOLS)[number];
export const isTool = (v: unknown): v is Tool => TOOLS.includes(v as Tool);

/** Private bucket for photos and logos. */
export const FILES_BUCKET = "marketing";

export const fail = (error: string, status: number, code?: string) =>
  Response.json({ error, code }, { status });

/**
 * Every tool route starts here. Signup is open, so being signed in is not
 * enough: the tools (and the searches and AI they use) are for the team.
 */
export async function requireTeam() {
  // tool_docs and the lead_finder_* functions are not in the generated types.
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { response: fail("Sign in again to carry on.", 401) } as const;
  const { data } = await supabase
    .from("team_members").select("user_id").eq("user_id", user.id).limit(1);
  if (!data?.length) return { response: fail("Only the Northdesk team can use this.", 403) } as const;
  return { supabase, user, response: null } as const;
}
