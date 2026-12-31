import { FILES_BUCKET, fail, requireTeam } from "@/lib/tools/server";

export async function POST(request: Request) {
  const { supabase, user, response } = await requireTeam();
  if (response) return response;
  const type = request.headers.get("content-type") ?? "";
  if (!/^image\/(png|jpeg|webp)$/.test(type)) return fail("Only photos can be saved here.", 415);
  const id = crypto.randomUUID();
  const { error } = await supabase.storage.from(FILES_BUCKET)
    .upload(`${user.id}/${id}`, await request.arrayBuffer(), { contentType: type });
  return error ? fail("The photo was not saved. Try again.", 502) : Response.json({ id });
}
