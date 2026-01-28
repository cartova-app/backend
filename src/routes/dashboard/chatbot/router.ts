import { convertToModelMessages, streamText, type UIMessage } from 'ai';
import { Hono } from 'hono';
import { createOllama } from 'ollama-ai-provider-v2';
import env from '../../../env.js';
import { buildSystemPrompt, chatbotRoute } from './config.js';

const router = new Hono();

const ollama = createOllama({
  baseURL: 'https://ollama.cartova.dev/api',
  headers: {
    Authorization: `Bearer ${env.OLLAMA_API_KEY}`,
  },
});

router.post('/', ...chatbotRoute, async (c) => {
  const { messages }: { messages: UIMessage[] } = await c.req.json();

  const user = c.user;
  const organization = c.organization;

  const result = streamText({
    model: ollama('gemma3'),
    system: buildSystemPrompt(user?.name || 'Guest', organization?.name || null),
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
});

export default router;
