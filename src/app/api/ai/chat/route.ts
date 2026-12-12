import { getAIProvider } from "@/lib/ai";
import { buildContext, type AIPageContext } from "@/lib/ai/context";
import { CHAT_SYSTEM } from "@/lib/ai/prompts";
import { ALL_ACTION_TOOLS } from "@/lib/ai/tools";
import type { ChatMessage } from "@/lib/ai/types";
import { requireUser, aiErrorResponse } from "@/app/api/ai/_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  messages: ChatMessage[];
  pageContext?: AIPageContext;
}

/**
 * Streaming chat endpoint. Emits newline-delimited JSON events so the client
 * can render tokens as they arrive without pulling in an SSE library.
 */
export async function POST(request: Request) {
  const { supabase, response } = await requireUser();
  if (response) return response;

  try {
    const body = (await request.json()) as ChatRequestBody;
    const messages = (body.messages ?? []).filter(
      (m) => m && typeof m.content === "string" && m.content.trim() !== ""
    );

    if (messages.length === 0) {
      return Response.json({ error: "No message provided" }, { status: 400 });
    }

    const crmContext = await buildContext(
      supabase,
      body.pageContext ?? { scope: "general" }
    );

    const provider = getAIProvider();
    const events = provider.stream({
      system: `${CHAT_SYSTEM}\n\n---\n\n${crmContext}`,
      messages,
      tools: ALL_ACTION_TOOLS,
      maxTokens: 2048,
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of events) {
            controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
          }
        } catch (error) {
          controller.enqueue(
            encoder.encode(
              JSON.stringify({
                type: "error",
                message:
                  error instanceof Error ? error.message : "Stream failed",
              }) + "\n"
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
