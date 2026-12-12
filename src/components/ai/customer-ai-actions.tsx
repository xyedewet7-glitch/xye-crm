"use client";

import * as React from "react";
import { Sparkles, Mail, FileText, ListTodo, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AIResultDialog } from "@/components/ai/ai-result-dialog";
import { AIChat } from "@/components/ai/ai-chat";
import { Dialog } from "@/components/ui/dialog";
import { useAIGenerate, type GenerationKind } from "@/hooks/use-ai";
import type { AIPageContext } from "@/lib/ai/context";

const ACTIONS: {
  kind: GenerationKind;
  label: string;
  icon: React.ElementType;
  title: string;
  description: string;
  input?: string;
}[] = [
  {
    kind: "customer_summary",
    label: "Summarize",
    icon: Sparkles,
    title: "Customer summary",
    description: "Generated from this customer's notes, deals, and tasks.",
  },
  {
    kind: "email",
    label: "Follow-up email",
    icon: Mail,
    title: "Follow-up email",
    description: "Drafted from this customer's history.",
    input: "Write a follow-up email to this customer.",
  },
  {
    kind: "proposal",
    label: "Proposal",
    icon: FileText,
    title: "Project proposal",
    description: "Based on this customer's notes, requirements, and deal value.",
  },
  {
    kind: "extract_tasks",
    label: "Tasks from notes",
    icon: ListTodo,
    title: "Suggested tasks",
    description: "Extracted from this customer's notes.",
    input:
      "Extract actionable tasks from this customer's notes and recent activity.",
  },
];

/**
 * The ✨ buttons on the customer detail page. Each one sends this
 * customer's full record — notes, deals, tasks — to the AI automatically;
 * the user never copies or pastes anything.
 */
export function CustomerAIActions({ customerId }: { customerId: string }) {
  const pageContext: AIPageContext = { scope: "customer", customerId };
  const { generate, isLoading, result, setResult } = useAIGenerate();
  const [active, setActive] = React.useState<(typeof ACTIONS)[number] | null>(
    null
  );
  const [chatOpen, setChatOpen] = React.useState(false);

  async function run(action: (typeof ACTIONS)[number]) {
    setActive(action);
    setResult(null);
    await generate(action.kind, pageContext, action.input);
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {ACTIONS.map((action) => (
          <Button
            key={action.kind}
            variant="outline"
            size="sm"
            onClick={() => run(action)}
            disabled={isLoading}
          >
            <action.icon className="h-3.5 w-3.5 text-brand-500" />
            {action.label}
          </Button>
        ))}
        <Button variant="outline" size="sm" onClick={() => setChatOpen(true)}>
          <MessageSquare className="h-3.5 w-3.5 text-brand-500" />
          Ask about them
        </Button>
      </div>

      <AIResultDialog
        open={!!active}
        onClose={() => {
          setActive(null);
          setResult(null);
        }}
        title={active?.title ?? ""}
        description={active?.description}
        isLoading={isLoading}
        text={result?.text ?? null}
        toolCalls={result?.toolCalls}
      />

      <Dialog
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        title="Ask about this customer"
        description="The assistant already has their full history."
        maxWidth="max-w-2xl"
      >
        <div className="h-[60vh]">
          <AIChat pageContext={pageContext} />
        </div>
      </Dialog>
    </>
  );
}
