import { getAIProvider } from "@/lib/ai";
import { buildContext, type AIPageContext } from "@/lib/ai/context";
import {
  CUSTOMER_SUMMARY_SYSTEM,
  EMAIL_SYSTEM,
  PROPOSAL_SYSTEM,
  MEETING_SUMMARY_SYSTEM,
  TASK_EXTRACTION_SYSTEM,
} from "@/lib/ai/prompts";
import { CREATE_TASK_TOOL } from "@/lib/ai/tools";
import { requireUser, aiErrorResponse } from "@/app/api/ai/_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type GenerationKind =
  | "customer_summary"
  | "email"
  | "proposal"
  | "meeting_summary"
  | "extract_tasks"
  | "deal_analysis";

const SYSTEM_BY_KIND: Record<GenerationKind, string> = {
  customer_summary: CUSTOMER_SUMMARY_SYSTEM,
  email: EMAIL_SYSTEM,
  proposal: PROPOSAL_SYSTEM,
  meeting_summary: MEETING_SUMMARY_SYSTEM,
  extract_tasks: TASK_EXTRACTION_SYSTEM,
  deal_analysis: `${CUSTOMER_SUMMARY_SYSTEM}`,
};

const DEFAULT_INSTRUCTION: Record<GenerationKind, string> = {
  customer_summary: "Summarise this customer.",
  email: "Write a follow-up email to this customer.",
  proposal: "Write a proposal for this customer.",
  meeting_summary: "Summarise these meeting notes.",
  extract_tasks: "Extract the action items as tasks.",
  deal_analysis:
    "Analyse this deal: its health, the next best action, risks, and a suggested follow-up.",
};

interface GenerateRequestBody {
  kind: GenerationKind;
  pageContext?: AIPageContext;
  /** Extra user input — e.g. the email angle, or pasted meeting notes. */
  input?: string;
}

/**
 * One-shot (non-streaming) generation for the ✨ buttons: customer
 * summaries, emails, proposals, meeting summaries, task extraction, and
 * deal analysis.
 */
export async function POST(request: Request) {
  const { supabase, response } = await requireUser();
  if (response) return response;

  try {
    const body = (await request.json()) as GenerateRequestBody;
    const kind = body.kind;

    if (!kind || !(kind in SYSTEM_BY_KIND)) {
      return Response.json({ error: "Unknown generation kind" }, { status: 400 });
    }

    const crmContext = await buildContext(
      supabase,
      body.pageContext ?? { scope: "general" }
    );

    const userInput = body.input?.trim()
      ? body.input.trim()
      : DEFAULT_INSTRUCTION[kind];

    const provider = getAIProvider();
    const result = await provider.generate({
      system: `${SYSTEM_BY_KIND[kind]}\n\n---\n\n${crmContext}`,
      messages: [{ role: "user", content: userInput }],
      // Only task extraction proposes writes; everything else is read-only text.
      tools: kind === "extract_tasks" ? [CREATE_TASK_TOOL] : undefined,
      maxTokens: kind === "proposal" ? 3000 : 2000,
    });

    return Response.json({ text: result.text, toolCalls: result.toolCalls });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
