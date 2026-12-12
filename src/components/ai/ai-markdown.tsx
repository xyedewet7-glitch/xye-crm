import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/** Renders AI markdown output with styling matched to the app's design. */
export function AIMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "text-sm leading-relaxed text-ink-700 dark:text-ink-200",
        "[&_p]:mb-3 [&_p:last-child]:mb-0",
        "[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:text-ink-900 dark:[&_h2]:text-white [&_h2:first-child]:mt-0",
        "[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:font-display [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-ink-900 dark:[&_h3]:text-white",
        "[&_ul]:mb-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5",
        "[&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5",
        "[&_strong]:font-semibold [&_strong]:text-ink-900 dark:[&_strong]:text-white",
        "[&_code]:rounded [&_code]:bg-ink-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.85em] dark:[&_code]:bg-ink-800",
        "[&_a]:text-brand-600 [&_a]:underline dark:[&_a]:text-brand-300",
        "[&_table]:mb-3 [&_table]:w-full [&_table]:text-left",
        "[&_th]:border-b [&_th]:border-ink-200 [&_th]:pb-1 [&_th]:pr-3 [&_th]:font-semibold dark:[&_th]:border-ink-700",
        "[&_td]:border-b [&_td]:border-ink-100 [&_td]:py-1 [&_td]:pr-3 dark:[&_td]:border-ink-800",
        "[&_blockquote]:border-l-2 [&_blockquote]:border-ink-200 [&_blockquote]:pl-3 [&_blockquote]:italic dark:[&_blockquote]:border-ink-700",
        className
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
