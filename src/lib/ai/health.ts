import { buildOllamaHeaders, OLLAMA_CONFIG } from './ollama.js';

type TagsResponse = {
  models?: Array<{ name?: string; model?: string }>;
};

function listInstalledModelNames(payload: TagsResponse): string[] {
  const models = payload.models ?? [];
  return models.map((m) => m.name ?? m.model ?? '').filter(Boolean);
}

/** True if tags list includes the configured model id or a tagged variant (e.g. gemma3 vs gemma3:latest). */
export function isConfiguredModelPresent(installedNames: string[], configuredModel: string): boolean {
  if (installedNames.some((n) => n === configuredModel)) {
    return true;
  }
  const prefix = `${configuredModel}:`;
  return installedNames.some((n) => n.startsWith(prefix));
}

/**
 * Lightweight reachability + model-presence check against Ollama's GET /api/tags.
 * Expects OLLAMA_BASE_URL to include the /api path segment (same as ollama-ai-provider-v2).
 */
export async function checkOllamaHealth(options?: {
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const fetchFn = options?.fetchFn ?? globalThis.fetch;
  const tagsUrl = `${OLLAMA_CONFIG.baseURL}/tags`;
  const headers = buildOllamaHeaders();

  try {
    const res = await fetchFn(tagsUrl, {
      method: 'GET',
      signal: options?.signal,
      ...(headers ? { headers } : {}),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `Ollama tags request failed with status ${res.status}`,
      };
    }

    const payload = (await res.json()) as TagsResponse;
    const names = listInstalledModelNames(payload);

    if (!isConfiguredModelPresent(names, OLLAMA_CONFIG.model)) {
      return {
        ok: false,
        error: `Configured model "${OLLAMA_CONFIG.model}" not found in Ollama tags response`,
      };
    }

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Ollama health check failed: ${message}` };
  }
}
