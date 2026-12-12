import type { AITool } from "@/lib/ai/types";

/**
 * Tools the AI may propose. Nothing here executes automatically — every
 * tool call is surfaced in the UI as a confirmation card, and only the
 * user's explicit click triggers the corresponding write (see
 * `src/app/api/ai/actions/route.ts`).
 */

export const CREATE_TASK_TOOL: AITool = {
  name: "create_task",
  description:
    "Propose creating a task in the CRM. Use when the user asks for a task, or when extracting action items from notes. The user must confirm before it is saved.",
  inputSchema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Short actionable task title, starting with a verb." },
      customer_id: {
        type: "string",
        description: "UUID of the related customer, taken from the CRM data. Omit if not clearly related to one.",
      },
      due_date: {
        type: "string",
        description: "Due date as YYYY-MM-DD. Omit if no deadline is implied.",
      },
    },
    required: ["title"],
  },
};

export const CREATE_NOTE_TOOL: AITool = {
  name: "create_note",
  description:
    "Propose logging a note against a customer. The user must confirm before it is saved.",
  inputSchema: {
    type: "object",
    properties: {
      customer_id: { type: "string", description: "UUID of the customer, taken from the CRM data." },
      content: { type: "string", description: "The note body. Plain text or light markdown." },
    },
    required: ["customer_id", "content"],
  },
};

export const UPDATE_DEAL_STAGE_TOOL: AITool = {
  name: "update_deal_stage",
  description:
    "Propose moving a deal to a different pipeline stage. The user must confirm before it is applied.",
  inputSchema: {
    type: "object",
    properties: {
      deal_id: { type: "string", description: "UUID of the deal, taken from the CRM data." },
      stage: {
        type: "string",
        enum: ["lead", "contacted", "proposal", "negotiation", "won", "lost"],
        description: "The new stage.",
      },
      reason: { type: "string", description: "One short line on why this move is suggested." },
    },
    required: ["deal_id", "stage"],
  },
};

export const ALL_ACTION_TOOLS: AITool[] = [
  CREATE_TASK_TOOL,
  CREATE_NOTE_TOOL,
  UPDATE_DEAL_STAGE_TOOL,
];
