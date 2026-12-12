"use client";

import * as React from "react";
import { Sparkles, ArrowUp, Square, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AIMarkdown } from "@/components/ai/ai-markdown";
import { AIActionCard } from "@/components/ai/ai-action-card";
import { useAIChat } from "@/hooks/use-ai";
import { cn } from "@/lib/utils";
import type { AIPageContext } from "@/lib/ai/context";

const SUGGESTED_PROMPTS = [
  "What should I focus on today?",
  "Which customers should I contact today?",
  "Which deals are close to closing?",
  "Show me my overdue tasks.",
  "Summarise my biggest customer.",
  "Which deals are at risk?",
];

function TypingDots() {
  return (
    <span className="inline-flex gap-1 py-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-300 dark:bg-ink-600"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

export function AIChat({
  pageContext,
  className,
}: {
  pageContext: AIPageContext;
  className?: string;
}) {
  const { messages, send, stop, reset, isStreaming } = useAIChat(pageContext);
  const [input, setInput] = React.useState("");
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Keep the newest message in view as tokens stream in.
  React.useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  function submit() {
    if (!input.trim() || isStreaming) return;
    send(input);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  const isEmpty = messages.length === 0;

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin">
        {isEmpty ? (
          <div className="flex h-full flex-col items-center justify-center px-4 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-900/30 dark:text-brand-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-ink-900 dark:text-white">
              Ask about your business
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-ink-400">
              I can see your customers, deals, tasks, and notes — ask me
              anything, or pick a starting point.
            </p>
            <div className="mt-6 flex w-full max-w-lg flex-wrap justify-center gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => send(prompt)}
                  className="rounded-full border border-ink-200 px-3.5 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50/60 hover:text-brand-700 dark:border-ink-700 dark:text-ink-300 dark:hover:border-brand-700 dark:hover:bg-brand-900/20 dark:hover:text-brand-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5 px-1 py-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-500 px-4 py-2.5 text-sm text-white">
                    {message.content}
                  </div>
                </div>
              ) : (
                <div key={message.id} className="flex gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-900/30 dark:text-brand-300">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-3">
                    {message.content ? (
                      <AIMarkdown content={message.content} />
                    ) : message.streaming ? (
                      <TypingDots />
                    ) : null}

                    {message.toolCalls?.map((toolCall) => (
                      <AIActionCard key={toolCall.id} toolCall={toolCall} />
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-ink-100 pt-3 dark:border-ink-800">
        <div className="flex items-end gap-2 rounded-xl border border-ink-200 bg-white p-2 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-400/30 dark:border-ink-700 dark:bg-ink-800">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder="Ask about your customers, deals, or tasks…"
            aria-label="Message the AI assistant"
            className="max-h-40 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-ink-900 outline-none placeholder:text-ink-300 dark:text-white dark:placeholder:text-ink-500"
          />
          {isStreaming ? (
            <Button size="icon" variant="outline" onClick={stop} aria-label="Stop generating">
              <Square className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              size="icon"
              onClick={submit}
              disabled={!input.trim()}
              aria-label="Send message"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between px-1">
          <p className="text-[11px] text-ink-400">
            AI can make mistakes — check anything important.
          </p>
          {!isEmpty && (
            <button
              onClick={reset}
              className="flex items-center gap-1 text-[11px] font-medium text-ink-400 transition-colors hover:text-ink-700 dark:hover:text-ink-200"
            >
              <RotateCcw className="h-3 w-3" /> New chat
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
