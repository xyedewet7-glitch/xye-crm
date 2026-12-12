import { z } from "zod";
import { requireUser } from "@/app/api/ai/_shared";
import { DEAL_STAGES } from "@/lib/validations/deal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Executes an AI-proposed action — but ONLY after the user has clicked
 * confirm in the UI. The model never reaches this endpoint itself.
 *
 * Two layers of protection:
 *  1. Every payload is re-validated with Zod here. The AI's tool input is
 *     treated as untrusted, because a model can hallucinate a malformed or
 *     out-of-range value.
 *  2. Writes go through the request-scoped Supabase client, so RLS rejects
 *     any attempt to touch a row the signed-in user doesn't own — even if a
 *     hallucinated UUID happened to belong to someone else.
 */

const createTaskSchema = z.object({
  action: z.literal("create_task"),
  title: z.string().trim().min(1).max(200),
  customer_id: z.string().uuid().optional().nullable(),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "due_date must be YYYY-MM-DD")
    .optional()
    .nullable(),
});

const createNoteSchema = z.object({
  action: z.literal("create_note"),
  customer_id: z.string().uuid(),
  content: z.string().trim().min(1).max(20000),
});

const updateDealStageSchema = z.object({
  action: z.literal("update_deal_stage"),
  deal_id: z.string().uuid(),
  stage: z.enum(DEAL_STAGES),
});

const actionSchema = z.discriminatedUnion("action", [
  createTaskSchema,
  createNoteSchema,
  updateDealStageSchema,
]);

export async function POST(request: Request) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;

  let parsed;
  try {
    parsed = actionSchema.safeParse(await request.json());
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!parsed.success) {
    return Response.json(
      { error: "That action wasn't valid", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const action = parsed.data;

  try {
    if (action.action === "create_task") {
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          user_id: user.id,
          title: action.title,
          customer_id: action.customer_id ?? null,
          due_date: action.due_date ?? null,
          completed: false,
        })
        .select()
        .single();
      if (error) throw error;
      return Response.json({ ok: true, created: data });
    }

    if (action.action === "create_note") {
      const { data, error } = await supabase
        .from("notes")
        .insert({
          user_id: user.id,
          customer_id: action.customer_id,
          content: action.content,
        })
        .select()
        .single();
      if (error) throw error;
      return Response.json({ ok: true, created: data });
    }

    // update_deal_stage
    const { data, error } = await supabase
      .from("deals")
      .update({ stage: action.stage })
      .eq("id", action.deal_id)
      .select()
      .single();

    if (error) throw error;
    if (!data) {
      // RLS filtered it out — the deal isn't theirs (or doesn't exist).
      return Response.json({ error: "Deal not found" }, { status: 404 });
    }
    return Response.json({ ok: true, updated: data });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Couldn't complete that action",
      },
      { status: 400 }
    );
  }
}
