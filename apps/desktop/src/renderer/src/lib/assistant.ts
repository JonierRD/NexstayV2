import { apiRequest } from './api/client';

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export async function askAssistant(
  messages: ChatMessage[],
  pageKey: string,
  conversationId: string
): Promise<string> {
  const response = await apiRequest<{ reply: string }>('/assistant/chat', {
    method: 'POST',
    body: { messages, pageKey, conversationId }
  });
  return response.reply;
}