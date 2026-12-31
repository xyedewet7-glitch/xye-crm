import { getAIProvider } from "@/lib/ai";
import { fail, requireTeam } from "@/lib/tools/server";

export const maxDuration = 60;

/** Marketing desk's "Write it with Claude". Uses the CRM's own Anthropic key, one call per press. */
export async function POST(request: Request) {
  const { response } = await requireTeam();
  if (response) return response;
  const b = await request.json().catch(() => null);
  if (typeof b?.prompt !== "string" || !b.prompt || b.prompt.length > 20_000) return fail("Nothing to write", 400);
  try {
    const { text } = await getAIProvider().generate({
      system: "You write marketing copy for a small agency's clients. Answer with exactly the JSON asked for and nothing else.",
      messages: [{ role: "user", content: b.prompt }],
      maxTokens: 3000,
    });
    return Response.json({ text });
  } catch (error) {
    console.error("marketing desk write failed", error instanceof Error ? error.message : error);
    const status = (error as { status?: number })?.status;
    return fail("Claude did not answer. Try again.", 502, status === 429 ? "rate_limited" : "failed");
  }
}
