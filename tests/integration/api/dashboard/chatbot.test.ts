import { simulateReadableStream } from 'ai';
import { MockLanguageModelV3 } from 'ai/test';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ollamaMocks = vi.hoisted(() => ({
  getOllamaModel: vi.fn(),
}));

/** Vitest cannot `vi.spyOn` ESM exports; delegate to the real `streamText` by default. */
const aiStreamTextMocks = vi.hoisted(() => ({
  streamTextImpl: vi.fn(),
  realStreamText: null as null | typeof import('ai').streamText,
}));

vi.mock('ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ai')>();
  aiStreamTextMocks.realStreamText = actual.streamText;
  aiStreamTextMocks.streamTextImpl.mockImplementation(actual.streamText);
  return {
    ...actual,
    streamText: aiStreamTextMocks.streamTextImpl,
  };
});

vi.mock('../../../../src/lib/ai/ollama.js', () => ({
  getOllamaModel: ollamaMocks.getOllamaModel,
  OLLAMA_CONFIG: {
    baseURL: 'http://test-ollama.invalid/api',
    model: 'gemma3',
  },
  buildOllamaHeaders: vi.fn(() => undefined),
  ollamaProviderHostForLogs: vi.fn(() => 'test-ollama.invalid'),
}));

import app from '../../../../src/app.js';
import { createAuthHeader, createTestUser } from '../../../utils/auth.js';
import '../../setup.js';

/** Deterministic stream chunks — see https://ai-sdk.dev/docs/ai-sdk-core/testing */
function mockChatbotModelStream() {
  return {
    stream: simulateReadableStream({
      chunks: [
        { type: 'text-start' as const, id: 'text-1' },
        { type: 'text-delta' as const, id: 'text-1', delta: 'Hello' },
        { type: 'text-delta' as const, id: 'text-1', delta: ', ' },
        { type: 'text-delta' as const, id: 'text-1', delta: 'world!' },
        { type: 'text-end' as const, id: 'text-1' },
        {
          type: 'finish' as const,
          finishReason: { unified: 'stop' as const, raw: undefined },
          logprobs: undefined,
          usage: {
            inputTokens: {
              total: 3,
              noCache: 3,
              cacheRead: undefined,
              cacheWrite: undefined,
            },
            outputTokens: {
              total: 10,
              text: 10,
              reasoning: undefined,
            },
          },
        },
      ],
    }),
  };
}

describe('Dashboard Chatbot API', () => {
  let mockLanguageModel: MockLanguageModelV3;

  beforeEach(() => {
    mockLanguageModel = new MockLanguageModelV3({
      doStream: async () => mockChatbotModelStream(),
    });
    ollamaMocks.getOllamaModel.mockReset();
    ollamaMocks.getOllamaModel.mockReturnValue(mockLanguageModel);

    aiStreamTextMocks.streamTextImpl.mockReset();
    aiStreamTextMocks.streamTextImpl.mockImplementation(aiStreamTextMocks.realStreamText!);
  });

  const chatPayload = {
    messages: [
      {
        id: 'msg-1',
        role: 'user' as const,
        parts: [{ type: 'text' as const, text: 'Hello' }],
      },
    ],
  };

  it('should return streaming response for authenticated user', async () => {
    const testUser = await createTestUser('password123', 'Chatbot User', 'admin');

    const response = await app.request('/api/dashboard/chatbot', {
      method: 'POST',
      headers: {
        ...createAuthHeader(testUser.session.token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chatPayload),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    expect(ollamaMocks.getOllamaModel).toHaveBeenCalled();
    expect(aiStreamTextMocks.streamTextImpl).toHaveBeenCalled();
    expect(mockLanguageModel.doStreamCalls.length).toBeGreaterThan(0);

    const body = await response.text();
    expect(body).toContain('Hello');
    expect(body).toContain('world!');
  });

  it('should return 401 Unauthorized when not authenticated', async () => {
    const response = await app.request('/api/dashboard/chatbot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(chatPayload),
    });

    expect(response.status).toBe(401);
    expect(aiStreamTextMocks.streamTextImpl).not.toHaveBeenCalled();
    expect(mockLanguageModel.doStreamCalls.length).toBe(0);
  });

  it('should return 503 when upstream model factory fails', async () => {
    ollamaMocks.getOllamaModel.mockImplementation(() => {
      throw new Error('ECONNREFUSED');
    });

    const testUser = await createTestUser('password123', 'Chatbot User 2', 'admin');

    const response = await app.request('/api/dashboard/chatbot', {
      method: 'POST',
      headers: {
        ...createAuthHeader(testUser.session.token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chatPayload),
    });

    expect(response.status).toBe(503);
    expect(aiStreamTextMocks.streamTextImpl).not.toHaveBeenCalled();

    const body = (await response.json()) as {
      statusCode: number;
      code?: string;
      message?: string;
    };
    expect(body.statusCode).toBe(503);
    expect(body.code).toBe('AI_PROVIDER_UNAVAILABLE');
    expect(body.message).toBe('AI provider unavailable. Please try again.');
  });

  it('should return 503 when streamText fails synchronously', async () => {
    aiStreamTextMocks.streamTextImpl.mockImplementation(() => {
      throw new Error('model requires more system memory');
    });

    const testUser = await createTestUser('password123', 'Chatbot User 3', 'admin');

    const response = await app.request('/api/dashboard/chatbot', {
      method: 'POST',
      headers: {
        ...createAuthHeader(testUser.session.token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chatPayload),
    });

    expect(response.status).toBe(503);
    const body = (await response.json()) as {
      statusCode: number;
      code?: string;
      message?: string;
    };
    expect(body.statusCode).toBe(503);
    expect(body.code).toBe('AI_PROVIDER_UNAVAILABLE');
    expect(body.message).toBe('AI provider unavailable. Please try again.');
  });
});
