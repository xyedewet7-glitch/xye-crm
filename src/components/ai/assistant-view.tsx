"use client";

import * as React from "react";
import { MessageSquare, ClipboardList } from "lucide-react";
import { AIChat } from "@/components/ai/ai-chat";
import { MeetingNotesPanel } from "@/components/ai/meeting-notes-panel";
import { cn } from "@/lib/utils";

type Tab = "chat" | "meeting";

export function AssistantView() {
  const [tab, setTab] = React.useState<Tab>("chat");

  const tabs = [
    { id: "chat" as const, label: "Chat", icon: MessageSquare },
    { id: "meeting" as const, label: "Meeting notes", icon: ClipboardList },
  ];

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-0 flex-col">
      <div className="shrink-0">
        <h1 className="font-display text-2xl font-semibold text-ink-900 dark:text-white">
          AI Assistant
        </h1>
        <p className="mt-1 text-sm text-ink-400">
          Connected to your live CRM data — customers, deals, tasks, and notes.
        </p>

        <div className="mt-4 flex items-center gap-1 border-b border-ink-100 dark:border-ink-800">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                tab === t.id
                  ? "border-brand-500 text-ink-900 dark:text-white"
                  : "border-transparent text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
              )}
              aria-selected={tab === t.id}
              role="tab"
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 min-h-0 flex-1">
        {tab === "chat" ? (
          <AIChat pageContext={{ scope: "general" }} />
        ) : (
          <MeetingNotesPanel />
        )}
      </div>
    </div>
  );
}
