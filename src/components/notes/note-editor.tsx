"use client";

import * as React from "react";
import { Bold, Italic, List, ListOrdered } from "lucide-react";
import { Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

interface NoteEditorProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  placeholder?: string;
}

function ToolbarButton({
  onClick,
  label,
  icon: Icon,
}: {
  onClick: () => void;
  label: string;
  icon: React.ElementType;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-md p-1.5 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-ink-700 dark:hover:text-white"
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

export function NoteEditor({ id, value, onChange, error, placeholder }: NoteEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  function wrapSelection(marker: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || "text";
    const next = value.slice(0, start) + marker + selected + marker + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    });
  }

  function applyLinePrefix(prefixFor: (lineIndex: number) => string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const lineStart = value.lastIndexOf("\n", Math.max(start - 1, 0)) + 1;
    let lineEnd = value.indexOf("\n", end);
    if (lineEnd === -1) lineEnd = value.length;

    const block = value.slice(lineStart, lineEnd);
    const lines = block.length > 0 ? block.split("\n") : [""];
    const nextBlock = lines.map((line, i) => `${prefixFor(i)}${line}`).join("\n");
    const next = value.slice(0, lineStart) + nextBlock + value.slice(lineEnd);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(lineStart, lineStart + nextBlock.length);
    });
  }

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-0.5 rounded-t-lg border border-b-0 border-ink-200 bg-ink-50/60 px-1.5 py-1 dark:border-ink-700 dark:bg-ink-800/60",
          error && "border-accent-danger"
        )}
      >
        <ToolbarButton label="Bold" icon={Bold} onClick={() => wrapSelection("**")} />
        <ToolbarButton label="Italic" icon={Italic} onClick={() => wrapSelection("*")} />
        <div className="mx-1 h-4 w-px bg-ink-200 dark:bg-ink-700" />
        <ToolbarButton
          label="Bullet list"
          icon={List}
          onClick={() => applyLinePrefix(() => "- ")}
        />
        <ToolbarButton
          label="Numbered list"
          icon={ListOrdered}
          onClick={() => applyLinePrefix((i) => `${i + 1}. `)}
        />
      </div>
      <Textarea
        id={id}
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "Write a note… select text and use the toolbar to format it."}
        rows={7}
        error={error}
        className="rounded-t-none"
      />
      <p className="mt-1.5 text-xs text-ink-400">
        Leave a blank line between paragraphs. Formatting is saved as plain text.
      </p>
    </div>
  );
}
