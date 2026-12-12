import { LogOut } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/supabase/actions";

export function AccountSettings({ email }: { email: string | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
            Email
          </p>
          <p className="mt-1 text-sm text-ink-700 dark:text-ink-200">
            {email ?? "—"}
          </p>
        </div>

        <div className="border-t border-ink-100 pt-4 dark:border-ink-800">
          <form action={signOut}>
            <Button type="submit" variant="outline">
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
