import type { LanguageModel } from 'ai';
import { createOllama } from 'ollama-ai-provider-v2';
import env from '../../env.js';

/** Headers for outbound requests to Ollama (Authorization only when configured). */
export function buildOllamaHeaders(): Record<string, string> | undefined {
  if (!env.OLLAMA_API_KEY) {
    return undefined;
  }
  return { Authorization: `Bearer ${env.OLLAMA_API_KEY}` };
}

export const OLLAMA_CONFIG = {
  baseURL: env.OLLAMA_BASE_URL,
  model: env.OLLAMA_CHAT_MODEL,
} as const;

/** Host segment of `OLLAMA_BASE_URL` for logs (no credentials). */
export function ollamaProviderHostForLogs(): string {
  try {
    return new URL(OLLAMA_CONFIG.baseURL).host;
  } catch {
    return 'unknown-host';
  }
}

/** Returns a fresh language model instance for the configured Ollama model (test-friendly factory). */
export function getOllamaModel(): LanguageModel {
  const headers = buildOllamaHeaders();
  const ollama = createOllama({
    baseURL: OLLAMA_CONFIG.baseURL,
    ...(headers ? { headers } : {}),
  });
  return ollama(OLLAMA_CONFIG.model);
}
