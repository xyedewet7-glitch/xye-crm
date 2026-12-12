import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Belt-and-suspenders: middleware already redirects unauthenticated
  // requests, but every protected server render re-checks here too, since
  // a page could theoretically be reached without middleware running.
  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, company_name")
    .eq("id", user.id)
    .single();

  return (
    <AppShell
      fullName={profile?.full_name ?? null}
      companyName={profile?.company_name ?? null}
      email={user.email ?? null}
    >
      {children}
    </AppShell>
  );
}
