"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/field";
import { profileFormSchema, type ProfileFormInput } from "@/lib/validations/settings";
import { useUpdateProfile } from "@/hooks/use-profile";
import type { Profile } from "@/lib/types/database.types";

export function ProfileForm({ profile }: { profile: Profile }) {
  const updateProfile = useUpdateProfile();

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      full_name: profile.full_name ?? "",
      company_name: profile.company_name ?? "",
      role: profile.role ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    await updateProfile.mutateAsync(values);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField
            label="Full name"
            htmlFor="full_name"
            error={errors.full_name?.message}
          >
            <Input id="full_name" error={!!errors.full_name} {...register("full_name")} />
          </FormField>

          <FormField
            label="Company name"
            htmlFor="company_name"
            error={errors.company_name?.message}
          >
            <Input
              id="company_name"
              placeholder="Acme Inc."
              error={!!errors.company_name}
              {...register("company_name")}
            />
          </FormField>

          <FormField label="Role" htmlFor="role" error={errors.role?.message}>
            <Input
              id="role"
              placeholder="Sales Manager"
              error={!!errors.role}
              {...register("role")}
            />
          </FormField>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={updateProfile.isPending} disabled={!isDirty}>
              Save changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
