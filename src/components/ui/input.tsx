import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-lg border bg-white px-3 text-sm text-ink-900 placeholder:text-ink-300 transition-colors",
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
    );
  }
);
Input.displayName = "Input";
