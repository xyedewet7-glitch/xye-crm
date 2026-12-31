import { fail, isTool, requireTeam } from "@/lib/tools/server";

export const dynamic = "force-dynamic";

/** Saved work for one tool. Row level security keeps it to the signed-in person. */
export async function GET(request: Request) {
  const { supabase, response } = await requireTeam();
  if (response) return response;
  const q = new URL(request.url).searchParams;
  if (!isTool(q.get("tool"))) return fail("Unknown tool", 400);
  const { data, error } = await supabase
    .from("tool_docs").select("doc_id, data")
    .eq("tool", q.get("tool")).eq("collection", q.get("collection"))
    .order("updated_at", { ascending: false }).limit(1000);
  if (error) return fail("Your saved work could not be loaded.", 502);
  return Response.json(data.map((d) => ({ id: d.doc_id, data: d.data })));
}

export async function PUT(request: Request) {
  const { supabase, user, response } = await requireTeam();
  if (response) return response;
  const b = await request.json().catch(() => null);
  if (!isTool(b?.tool) || !b.collection || !b.id || typeof b.data !== "object" || !b.data) return fail("Nothing to save", 400);
  const { error } = await supabase.from("tool_docs").upsert({
    user_id: user.id, tool: b.tool, collection: b.collection, doc_id: b.id, data: b.data,
    updated_at: new Date().toISOString(),
  });
  return error ? fail("That was not saved. Try again.", 502) : Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { supabase, user, response } = await requireTeam();
  if (response) return response;
  const q = new URL(request.url).searchParams;
  if (!isTool(q.get("tool")) || !q.get("collection") || !q.get("id")) return fail("Nothing to delete", 400);
  const { error } = await supabase.from("tool_docs").delete()
    .eq("user_id", user.id).eq("tool", q.get("tool"))
    .eq("collection", q.get("collection")).eq("doc_id", q.get("id"));
  return error ? fail("That was not deleted. Try again.", 502) : Response.json({ ok: true });
}
