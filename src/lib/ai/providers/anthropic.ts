import Anthropic from "@anthropic-ai/sdk";
import type {
  AIGenerateOptions,
  AIGenerateResult,
  AIProvider,
  AIStreamEvent,
  AIToolCall,
} from "@/lib/ai/types";
import { AIConfigurationError } from "@/lib/ai/types";

/**
 * Anthropic implementation of AIProvider.
 *
 * This is the ONLY file in the app that imports the Anthropic SDK. It runs
 * server-side exclusively (the API key is read from a non-NEXT_PUBLIC env
 * var, so it can never be bundled into browser JS).
 */

const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";
const DEFAULT_MAX_TOKENS = 2048;

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new AIConfigurationError(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local and restart the dev server."
    );
  }
  return new Anthropic({ apiKey });
}

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";

  async generate(options: AIGenerateOptions): Promise<AIGenerateResult> {
    const client = getClient();

    const response = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: options.maxTokens ?? DEFAULT_MAX_TOKENS,
      temperature: options.temperature,
      system: options.system,
      messages: options.messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      ...(options.tools?.length
        ? {
            tools: options.tools.map((t) => ({
              name: t.name,
              description: t.description,
              input_schema: t.inputSchema as Anthropic.Tool.InputSchema,
            })),
          }
        : {}),
    });

    let text = "";
    const toolCalls: AIToolCall[] = [];

    for (const block of response.content) {
      if (block.type === "text") {
        text += block.text;
      } else if (block.type === "tool_use") {
        toolCalls.push({
          id: block.id,
          name: block.name,
          input: (block.input ?? {}) as Record<string, unknown>,
        });
      }
    }

    return { text, toolCalls };
  }

  async *stream(options: AIGenerateOptions): AsyncIterable<AIStreamEvent> {
    const client = getClient();

    const stream = client.messages.stream({
      model: DEFAULT_MODEL,
      max_tokens: options.maxTokens ?? DEFAULT_MAX_TOKENS,
      temperature: options.temperature,
      system: options.system,
      messages: options.messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      ...(options.tools?.length
        ? {
            tools: options.tools.map((t) => ({
              name: t.name,
              description: t.description,
              input_schema: t.inputSchema as Anthropic.Tool.InputSchema,
            })),
          }
        : {}),
    });

    try {
      for await (const event of stream) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          yield { type: "text", text: event.delta.text };
        }
      }

      // Tool calls only make sense once the full message has assembled,
      // since input JSON arrives in fragments across deltas.
      const final = await stream.finalMessage();
      for (const block of final.content) {
        if (block.type === "tool_use") {
          yield {
            type: "tool_call",
            toolCall: {
              id: block.id,
              name: block.name,
              input: (block.input ?? {}) as Record<string, unknown>,
            },
          };
        }
      }

      yield { type: "done" };
    } catch (error) {
      yield {
        type: "error",
        message: error instanceof Error ? error.message : "AI request failed",
      };
    }
  }
}
