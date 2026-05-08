import { convertToModelMessages, streamText, type UIMessage } from 'ai';
import {
  CHATBOT_AI_STREAM_ERROR_SSE_LINE,
  ChatbotAiProviderError,
  logChatbotAiFailure,
} from '../../utils/errors.js';
import { buildSystemPrompt } from './chatbot-prompt.js';
import { getOllamaModel, OLLAMA_CONFIG, ollamaProviderHostForLogs } from './ollama.js';

export type DashboardChatbotStreamParams = {
  messages: UIMessage[];
  userDisplayName: string;
  organizationName: string | null;
  requestId: string;
};

export async function streamDashboardChatbotResponse(params: DashboardChatbotStreamParams): Promise<Response> {
  const { messages, userDisplayName, organizationName, requestId } = params;
  const providerHost = ollamaProviderHostForLogs();
  const model = OLLAMA_CONFIG.model;

  try {
    const result = streamText({
      model: getOllamaModel(),
      system: buildSystemPrompt(userDisplayName, organizationName),
      messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        logChatbotAiFailure({
          scope: 'chatbot_stream',
          requestId,
          providerHost,
          model,
          error,
        });
        return CHATBOT_AI_STREAM_ERROR_SSE_LINE;
      },
    });
  } catch (cause) {
    throw new ChatbotAiProviderError({
      requestId,
      providerHost,
      model,
      cause,
    });
  }
}
