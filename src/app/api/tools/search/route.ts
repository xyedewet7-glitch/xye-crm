import { fail, requireTeam } from "@/lib/tools/server";

export const maxDuration = 60;

/** Only Treg's ":free" calls are allowed, so this route can never spend money. */
const FREE = new Set([
  "dataforseo.serp-google-maps-live-advanced:free",
  "crawl4ai.google.serp.maps:free",
  "crawl4ai.web.scrape:free",
  "firecrawl.web.scrape:free",
  "treg.google.ads.transparency:free",
]);

export async function POST(request: Request) {
  const { response } = await requireTeam();
  if (response) return response;
  const token = process.env.TREG_TOKEN;
  if (!token) return fail("Searching inside the CRM is not switched on yet.", 503, "not_set_up");
  const b = await request.json().catch(() => null);
  if (!FREE.has(b?.endpoint_id)) return fail("Unknown search", 400);
  try {
    const r = await fetch(`https://treg.to/call/${b.endpoint_id}`, {
      method: "POST",
      headers: { "X-Treg-Token": token, "Content-Type": "application/json" },
      body: JSON.stringify(b.params ?? {}),
      signal: AbortSignal.timeout(55_000),
    });
    return Response.json({ status: r.status, body: await r.json().catch(() => null) });
  } catch {
    return fail("The search did not answer. Try again in a minute.", 504, "tool_error");
  }
}
