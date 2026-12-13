import type { Metadata } from "next";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Continue — Northdesk" };

/**
 * Landing page for links in auth emails (password reset, invites).
 *
 * The link itself does nothing: the person has to press the button. Email
 * scanners (Outlook, Gmail) open links in the background, and a link that
 * logged someone in straight away would be "used up" before they clicked it.
 * The token_hash in the link works in any browser or device, unlike the
 * default link, which only works in the browser that asked for it.
 */
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value : "";
  };
  const tokenHash = pick("token_hash");
  const type = pick("type");
  const next = pick("next");
  const isReset = type === "recovery";

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">
        {isReset ? "Reset your password" : "Continue to Northdesk"}
      </h1>
      <p className="mt-1.5 text-sm text-ink-500">
        {isReset
          ? "Press the button to choose a new password."
          : "Press the button to finish signing in."}
      </p>
      {tokenHash && type ? (
        <form method="post" action="/auth/confirm/verify" className="mt-6">
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={next} />
          <Button type="submit" className="w-full">
            Continue
          </Button>
        </form>
      ) : (
        <p className="mt-6 text-sm text-red-600">
          This link is missing information. Ask for a new email from the
          Forgot password page.
        </p>
      )}
    </div>
  );
}
