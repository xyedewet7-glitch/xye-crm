import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Every AI route starts here. Returns the request-scoped Supabase client
 * (which carries the user's session, so RLS applies to every query the AI
 * context layer makes) or a 401 if nobody is signed in.
 */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabase: null,
      user: null,
      response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }),
    } as const;
  }

  return { supabase, user, response: null } as const;
}

export function aiErrorResponse(error: unknown) {
  const message =
    error instanceof Error ? error.message : "The AI request failed unexpectedly.";
  // Surfaced to the user, so keep it actionable but don't leak internals.
  const isConfig = message.includes("ANTHROPIC_API_KEY");
  return NextResponse.json(
    { error: isConfig ? message : "The AI request failed. Please try again." },
    { status: isConfig ? 500 : 502 }
  );
}
