"use client";

import * as React from "react";
import { toast } from "sonner";
import type { AIPageContext } from "@/lib/ai/context";
import type { AIToolCall, AIStreamEvent } from "@/lib/ai/types";

export interface UIChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: AIToolCall[];
  streaming?: boolean;
}

function newId() {
  return Math.random().toString(36).slice(2);
}

/** Streaming chat against /api/ai/chat. */
export function useAIChat(pageContext: AIPageContext) {
  const [messages, setMessages] = React.useState<UIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const abortRef = React.useRef<AbortController | null>(null);

  const send = React.useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      const userMessage: UIChatMessage = {
        id: newId(),
        role: "user",
        content: trimmed,
      };
      const assistantId = newId();

      setMessages((prev) => [
        ...prev,
        userMessage,
        { id: assistantId, role: "assistant", content: "", streaming: true },
      ]);
      setIsStreaming(true);

      const history = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, pageContext }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || "The AI request failed.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        // Server emits newline-delimited JSON; a chunk can split a line.
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const raw of lines) {
            if (!raw.trim()) continue;
            let event: AIStreamEvent;
            try {
              event = JSON.parse(raw);
            } catch {
              continue;
            }

            if (event.type === "text") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + event.text }
                    : m
                )
              );
            } else if (event.type === "tool_call") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, toolCalls: [...(m.toolCalls ?? []), event.toolCall] }
                    : m
                )
              );
            } else if (event.type === "error") {
              throw new Error(event.message);
            }
          }
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          // User stopped it deliberately — not an error worth surfacing.
        } else {
          const message =
            error instanceof Error ? error.message : "The AI request failed.";
          toast.error(message);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId && !m.content
                ? { ...m, content: `_${message}_` }
                : m
            )
          );
        }
      } finally {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m))
        );
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [messages, isStreaming, pageContext]
  );

  const stop = React.useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
  }, []);

  return { messages, send, stop, reset, isStreaming };
}

export type GenerationKind =
  | "customer_summary"
  | "email"
  | "proposal"
  | "meeting_summary"
  | "extract_tasks"
  | "deal_analysis";

export interface GenerationResult {
  text: string;
  toolCalls: AIToolCall[];
}

/** One-shot generation for the ✨ buttons. */
export function useAIGenerate() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [result, setResult] = React.useState<GenerationResult | null>(null);

  const generate = React.useCallback(
    async (
      kind: GenerationKind,
      pageContext: AIPageContext,
      input?: string
    ): Promise<GenerationResult | null> => {
      setIsLoading(true);
      setResult(null);
      try {
        const res = await fetch("/api/ai/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, pageContext, input }),
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || "The AI request failed.");
        const next: GenerationResult = {
          text: payload.text ?? "",
          toolCalls: payload.toolCalls ?? [],
        };
        setResult(next);
        return next;
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "The AI request failed."
        );
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return { generate, isLoading, result, setResult };
}

/** Executes a user-confirmed AI action. */
export function useAIAction() {
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  const run = React.useCallback(
    async (toolCall: AIToolCall): Promise<boolean> => {
      setPendingId(toolCall.id);
      try {
        const res = await fetch("/api/ai/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: toolCall.name, ...toolCall.input }),
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || "Couldn't complete that action");

        const labels: Record<string, string> = {
          create_task: "Task created",
          create_note: "Note created",
          update_deal_stage: "Deal stage updated",
        };
        toast.success(labels[toolCall.name] ?? "Done");
        return true;
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Couldn't complete that action"
        );
        return false;
      } finally {
        setPendingId(null);
      }
    },
    []
  );

  return { run, pendingId };
}
