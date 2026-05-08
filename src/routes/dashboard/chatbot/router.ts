import type { UIMessage } from 'ai';
import { Hono } from 'hono';
import { streamDashboardChatbotResponse } from '../../../lib/ai/chatbot-stream.js';
import { getRequestId } from '../../../utils/request-id.js';
import { chatbotRoute } from './config.js';

const router = new Hono();

router.post('/', ...chatbotRoute, async (c) => {
  const { messages }: { messages: UIMessage[] } = await c.req.json();

  return streamDashboardChatbotResponse({
    messages,
    userDisplayName: c.user?.name ?? 'Guest',
    organizationName: c.organization?.name ?? null,
    requestId: getRequestId(c),
  });
});

export default router;
