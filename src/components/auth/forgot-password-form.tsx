"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";
import { forgotPassword } from "@/lib/supabase/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/field";
import { AlertCircle, ArrowLeft, MailCheck } from "lucide-react";

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = (values: ForgotPasswordInput) => {
    setFormError(null);
    const formData = new FormData();
    formData.set("email", values.email);

    startTransition(async () => {
      const result = await forgotPassword(formData);
      if (result?.error) setFormError(result.error);
      if (result?.success) setSent(true);
    });
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-xl font-semibold text-ink-900">
          Reset link sent
        </h1>
        <p className="mt-1.5 max-w-xs text-sm text-ink-400">
          If an account exists for that email, we&apos;ve sent a link to reset your password.
        </p>
        <Link href="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 hover:text-brand-600">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 hover:text-ink-600">
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </Link>
      <h1 className="font-display text-2xl font-semibold text-ink-900">
        Forgot your password?
      </h1>
      <p className="mt-1.5 text-sm text-ink-400">
        Enter your email and we&apos;ll send you a reset link.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
        {formError && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {formError}
          </div>
        )}

        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            error={!!errors.email}
            {...register("email")}
          />
        </FormField>

        <Button type="submit" className="w-full" size="lg" loading={pending}>
          Send reset link
        </Button>
      </form>
    </div>
  );
}
