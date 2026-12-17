import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AiChatRequestPayload,
  AiChatResponse,
  AiChatStreamChunk,
} from '@/types/aiChat';
import type { ApiResponse } from '@/types/api';

function resolveStreamUrl(): string {
  const baseUrl = (apiClient.defaults.baseURL || 'http://localhost:5113/api').replace(/\/+$/, '');
  return `${baseUrl}${ENDPOINTS.aiChat.stream}`;
}

export const aiChatService = {
  sendMessage: (payload: AiChatRequestPayload) =>
    apiClient.post<unknown, ApiResponse<AiChatResponse>>(
      ENDPOINTS.aiChat.send,
      payload,
      { timeout: 45000 },
    ),

  streamMessage: async (
    payload: AiChatRequestPayload,
    onChunk: (chunk: AiChatStreamChunk) => void,
    signal?: AbortSignal,
  ): Promise<void> => {
    const response = await fetch(resolveStreamUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(payload),
      signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`Stream failed with status ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let delimiterIndex = buffer.indexOf('\n\n');

      while (delimiterIndex !== -1) {
        const rawBlock = buffer.slice(0, delimiterIndex);
        buffer = buffer.slice(delimiterIndex + 2);
        delimiterIndex = buffer.indexOf('\n\n');

        const dataLines = rawBlock
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim());

        if (dataLines.length === 0) {
          continue;
        }

        const joinedPayload = dataLines.join('\n');
        if (!joinedPayload || joinedPayload === '[DONE]') {
          continue;
        }

        try {
          const parsedChunk = JSON.parse(joinedPayload) as AiChatStreamChunk;
          onChunk(parsedChunk);
        } catch {
          continue;
        }
      }
    }
  },
};
