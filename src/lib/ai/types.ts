/**
 * Provider-agnostic AI types.
 *
 * Nothing outside `src/lib/ai/providers/` should import a vendor SDK. The
 * rest of the app talks to the `AIProvider` interface only, so swapping
 * Anthropic for OpenAI/Gemini later means writing one new file in
 * `providers/` and changing one line in `index.ts`.
 */

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** A tool the model may call. Shape is intentionally vendor-neutral —
 * JSON Schema is the common denominator across Anthropic/OpenAI/Gemini. */
export interface AITool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

/** A tool call the model wants to make. The app NEVER executes these
 * directly — they're surfaced to the user for confirmation first. */
export interface AIToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface AIGenerateOptions {
  system: string;
  messages: ChatMessage[];
  tools?: AITool[];
  maxTokens?: number;
  temperature?: number;
}

export interface AIGenerateResult {
  text: string;
  toolCalls: AIToolCall[];
}

/** Streaming events, normalised across providers. */
export type AIStreamEvent =
  | { type: "text"; text: string }
  | { type: "tool_call"; toolCall: AIToolCall }
  | { type: "done" }
  | { type: "error"; message: string };

export interface AIProvider {
  readonly name: string;
  /** One-shot generation — used by summaries, emails, proposals, etc. */
  generate(options: AIGenerateOptions): Promise<AIGenerateResult>;
  /** Streaming generation — used by the chat interface. */
  stream(options: AIGenerateOptions): AsyncIterable<AIStreamEvent>;
}

export class AIConfigurationError extends Error {}
