import { describeRoute } from 'hono-openapi';
import { requiresSignedInUser } from '../../../middlewares/auth.js';

export const chatbotRoute = [
  requiresSignedInUser,
  describeRoute({
    summary: 'Chatbot Endpoint',
    description:
      'Dashboard chatbot with streamed responses (Ollama via AI SDK). Use the AI SDK UI helpers to call this endpoint.',
    tags: ['Chatbot'],
  }),
] as const;
