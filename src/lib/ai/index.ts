import type { AIProvider } from "@/lib/ai/types";
import { AnthropicProvider } from "@/lib/ai/providers/anthropic";

/**
 * Single place the app resolves its AI provider.
 *
 * To switch vendors: write a new class in `providers/` implementing
 * `AIProvider`, then return it here. No other file needs to change.
 */
let cached: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (!cached) {
    cached = new AnthropicProvider();
  }
  return cached;
}

export * from "@/lib/ai/types";
