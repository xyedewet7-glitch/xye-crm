import { getAIProvider } from "@/lib/ai";
import { buildContext } from "@/lib/ai/context";
import { DAILY_SUGGESTIONS_SYSTEM } from "@/lib/ai/prompts";
import { requireUser, aiErrorResponse } from "@/app/api/ai/_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Powers the "Today's AI Suggestions" dashboard widget. */
export async function POST() {
  const { supabase, response } = await requireUser();
  if (response) return response;

  try {
    const crmContext = await buildContext(supabase, { scope: "dashboard" });

    const provider = getAIProvider();
    const result = await provider.generate({
      system: `${DAILY_SUGGESTIONS_SYSTEM}\n\n---\n\n${crmContext}`,
      messages: [
        { role: "user", content: "What should I focus on today?" },
      ],
      maxTokens: 1000,
    });

    return Response.json({ text: result.text });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
