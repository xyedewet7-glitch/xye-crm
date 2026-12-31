import { requireTeam } from "@/lib/tools/server";

export const dynamic = "force-dynamic";

/** Which optional parts are switched on. Says yes or no only, never a key. */
export async function GET() {
  const { response } = await requireTeam();
  if (response) return response;
  return Response.json({ search: !!process.env.TREG_TOKEN, write: !!process.env.ANTHROPIC_API_KEY });
}
