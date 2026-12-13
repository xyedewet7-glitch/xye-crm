import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: EmailOtpType[] = [
  "recovery",
  "invite",
  "signup",
  "magiclink",
  "email",
  "email_change",
];

/** Only allow redirects to a path on this site. */
function safeNext(raw: string | null, fallback: string) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const tokenHash = form.get("token_hash");
  const type = form.get("type") as EmailOtpType | null;
  const fallback = type === "recovery" || type === "invite" ? "/reset-password" : "/dashboard";
  const next = safeNext(form.get("next") as string | null, fallback);

  if (typeof tokenHash === "string" && tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url), 303);
    }
  }

  return NextResponse.redirect(new URL("/login?error=link-expired", request.url), 303);
}
