"use client";

import * as React from "react";
import { Sparkles, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { Card, CardContent } from "@/components/ui/card";
import { AIMarkdown } from "@/components/ai/ai-markdown";
import { AIActionCard } from "@/components/ai/ai-action-card";
import { useAIGenerate } from "@/hooks/use-ai";
import type { AIToolCall } from "@/lib/ai/types";

/**
 * Meeting notes → structured summary, and separately → extracted tasks the
 * user can save into the real Tasks module after confirming each one.
 */
export function MeetingNotesPanel() {
  const [notes, setNotes] = React.useState("");
  const [summary, setSummary] = React.useState<string | null>(null);
  const [taskCalls, setTaskCalls] = React.useState<AIToolCall[]>([]);
  const { generate, isLoading } = useAIGenerate();
  const [mode, setMode] = React.useState<"summary" | "tasks" | null>(null);

  async function run(kind: "meeting_summary" | "extract_tasks") {
    if (!notes.trim()) return;
    setMode(kind === "meeting_summary" ? "summary" : "tasks");
    setSummary(null);
    setTaskCalls([]);

    const result = await generate(kind, { scope: "general" }, notes);
    if (!result) return;

    if (kind === "meeting_summary") {
      setSummary(result.text);
    } else {
      setTaskCalls(result.toolCalls);
      setSummary(result.text || null);
    }
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="space-y-4 pb-4">
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={8}
          placeholder="Paste your meeting notes here…"
          aria-label="Meeting notes"
        />

        <div className="flex flex-wrap gap-2.5">
          <Button
            onClick={() => run("meeting_summary")}
            loading={isLoading && mode === "summary"}
            disabled={!notes.trim() || isLoading}
          >
            <Sparkles className="h-4 w-4" />
            Summarise meeting
          </Button>
          <Button
            variant="outline"
            onClick={() => run("extract_tasks")}
            loading={isLoading && mode === "tasks"}
            disabled={!notes.trim() || isLoading}
          >
            <ListTodo className="h-4 w-4" />
            Extract tasks
          </Button>
        </div>

        {summary && (
          <Card>
            <CardContent>
              <AIMarkdown content={summary} />
            </CardContent>
          </Card>
        )}

        {taskCalls.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-sm font-medium text-ink-700 dark:text-ink-200">
              {taskCalls.length} task{taskCalls.length === 1 ? "" : "s"} found —
              confirm each to save it to your Tasks.
            </p>
            {taskCalls.map((call) => (
              <AIActionCard key={call.id} toolCall={call} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
