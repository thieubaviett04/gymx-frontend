import type { ConsultationRequestItem } from './consultation';

export interface AiChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface AiChatRequestPayload {
  sessionId?: string;
  message: string;
  history: AiChatHistoryItem[];
}

export interface AiChatMeta {
  routeTier: string;
  modelUsed: string;
  cacheHit: boolean;
  guardBlocked: boolean;
  latencyMs: number;
}

export interface AiChatResponse {
  sessionId: string;
  reply: string;
  quickReplies: string[];
  createdConsultation?: ConsultationRequestItem | null;
  meta: AiChatMeta;
}

export interface AiChatStreamChunk {
  type: 'status' | 'context' | 'delta' | 'done';
  message?: string;
  delta?: string;
  highlights?: string[];
  response?: AiChatResponse;
}
