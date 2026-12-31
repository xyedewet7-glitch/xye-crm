import { FILES_BUCKET, fail, requireTeam } from "@/lib/tools/server";

type Params = { params: Promise<{ id: string }> };
const valid = (id: string) => /^[0-9a-f-]{36}$/.test(id);

export async function GET(_: Request, { params }: Params) {
  const { supabase, user, response } = await requireTeam();
  if (response) return response;
  const { id } = await params;
  if (!valid(id)) return fail("Not found", 404);
  const { data } = await supabase.storage.from(FILES_BUCKET).download(`${user.id}/${id}`);
  if (!data) return fail("Not found", 404);
  return new Response(data, {
    headers: { "Content-Type": data.type, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" },
  });
}

export async function DELETE(_: Request, { params }: Params) {
  const { supabase, user, response } = await requireTeam();
  if (response) return response;
  const { id } = await params;
  if (!valid(id)) return fail("Not found", 404);
  const { error } = await supabase.storage.from(FILES_BUCKET).remove([`${user.id}/${id}`]);
  return error ? fail("The photo was not deleted.", 502) : Response.json({ ok: true });
}
