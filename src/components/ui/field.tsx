import * as React from "react";
import { cn } from "@/lib/utils";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "mb-1.5 block text-sm font-medium text-ink-700 dark:text-ink-200",
        className
      )}
      {...props}
    />
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p className="mt-1.5 text-xs font-medium text-accent-danger">{children}</p>
  );
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && (
        <p className="mt-1.5 text-xs text-ink-400">{hint}</p>
      )}
      <FieldError>{error}</FieldError>
    </div>
  );
}

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }
>(({ className, error, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex w-full rounded-lg border bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-300 transition-colors",
      "focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-400",
      "disabled:cursor-not-allowed disabled:opacity-50",
      "dark:bg-ink-800 dark:text-ink-50 dark:placeholder:text-ink-500",
      error
        ? "border-accent-danger focus:ring-red-400/30 focus:border-accent-danger"
        : "border-ink-200 dark:border-ink-700",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-900 transition-colors",
      "focus:outline-none focus:ring-2 focus:ring-brand-400/40 focus:border-brand-400",
      "dark:bg-ink-800 dark:text-ink-50 dark:border-ink-700",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
