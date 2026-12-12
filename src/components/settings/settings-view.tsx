"use client";

import { ProfileForm } from "@/components/settings/profile-form";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { ThemeSettings } from "@/components/settings/theme-settings";
import { AccountSettings } from "@/components/settings/account-settings";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AlertTriangle } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";

export function SettingsView() {
  const { data, isLoading, isError } = useProfile();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Manage your profile, appearance, and account.
        </p>
      </div>

      {isError ? (
        <Card className="p-5">
          <EmptyState
            icon={AlertTriangle}
            title="Couldn't load your profile"
            description="Something went wrong. Try refreshing the page."
          />
        </Card>
      ) : isLoading || !data ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-52" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ProfileForm profile={data.profile} />
          <ChangePasswordForm />
          <ThemeSettings />
          <AccountSettings email={data.email} />
        </div>
      )}
    </div>
  );
}
