import { useCallback, useEffect, useRef, useState } from 'react';
import { aiChatService } from '@/lib/api';
import type { AiChatHistoryItem } from '@/types/aiChat';
import type { ConsultationRequestItem } from '@/types/consultation';

export interface AiChatMessageItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  quickReplies?: string[];
  createdConsultation?: ConsultationRequestItem | null;
  thinkingTimeMs?: number;
  isStreaming?: boolean;
  statusText?: string;
  animateReveal?: boolean;
}

const INITIAL_QUICK_REPLIES = [
  'Bảng giá các gói tập?',
  'Người mới nên chọn gói nào?',
  'Huấn luyện viên nào có chứng chỉ?',
  'Đặt lịch ghé phòng tập',
];

function createSessionId(): string {
  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function createInitialMessages(): AiChatMessageItem[] {
  return [
    {
      id: 'welcome',
      role: 'model',
      text: 'Chào bạn đến với **GymX Training Club**. Mình hỗ trợ tra cứu bảng gói tập, chứng chỉ huấn luyện viên và ghi nhận lịch hẹn ghé quầy — bạn đang quan tâm nội dung nào?',
      quickReplies: INITIAL_QUICK_REPLIES,
      animateReveal: false,
    },
  ];
}

export function useAiConsultationChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());
  const [messages, setMessages] = useState<AiChatMessageItem[]>(() => createInitialMessages());
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const updateModelMessage = useCallback(
    (modelId: string, updater: (current: AiChatMessageItem) => AiChatMessageItem) => {
      setMessages((previousMessages) =>
        previousMessages.map((item) => (item.id === modelId ? updater(item) : item)),
      );
    },
    [],
  );

  const submitConversationTurn = useCallback(
    async (baseMessages: AiChatMessageItem[], trimmedText: string) => {
      const timestamp = Date.now();
      const userMessage: AiChatMessageItem = {
        id: `user-${timestamp}`,
        role: 'user',
        text: trimmedText,
      };
      const modelId = `model-${timestamp + 1}`;
      const streamingMessage: AiChatMessageItem = {
        id: modelId,
        role: 'model',
        text: '',
        isStreaming: true,
        animateReveal: true,
        statusText: 'Đang phân tích câu hỏi...',
        thinkingTimeMs: 0,
      };

      const historyForRequest: AiChatHistoryItem[] = baseMessages
        .filter((item) => item.id !== 'welcome')
        .slice(-10)
        .map((item) => ({
          role: item.role,
          text: item.text,
        }));

      setMessages([...baseMessages, userMessage, streamingMessage]);
      setSending(true);

      const startedAt = Date.now();
      const elapsedTimer = setInterval(() => {
        updateModelMessage(modelId, (current) =>
          current.isStreaming
            ? { ...current, thinkingTimeMs: Date.now() - startedAt }
            : current,
        );
      }, 100);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      let receivedAnyDelta = false;
      let receivedDone = false;

      try {
        await aiChatService.streamMessage(
          {
            sessionId,
            message: trimmedText,
            history: historyForRequest,
          },
          (chunk) => {
            if (chunk.type === 'status' && chunk.message) {
              updateModelMessage(modelId, (current) => ({
                ...current,
                statusText: chunk.message,
              }));
              scrollToBottom();
              return;
            }

            if (chunk.type === 'delta' && chunk.delta) {
              receivedAnyDelta = true;
              updateModelMessage(modelId, (current) => ({
                ...current,
                text: `${current.text}${chunk.delta}`,
                statusText: 'Đang trả lời...',
              }));
              return;
            }

            if (chunk.type === 'done' && chunk.response) {
              receivedDone = true;
              const finalData = chunk.response;
              if (finalData.sessionId) {
                setSessionId(finalData.sessionId);
              }

              updateModelMessage(modelId, (current) => ({
                ...current,
                text: finalData.reply || current.text,
                quickReplies: finalData.quickReplies ?? [],
                createdConsultation: finalData.createdConsultation ?? null,
                thinkingTimeMs: finalData.meta?.latencyMs ?? Date.now() - startedAt,
                isStreaming: false,
              }));
            }
          },
          abortController.signal,
        );

        if (!receivedDone) {
          updateModelMessage(modelId, (current) => ({
            ...current,
            isStreaming: false,
            thinkingTimeMs: Date.now() - startedAt,
          }));
        }
      } catch {
        if (abortController.signal.aborted) {
          return;
        }

        if (!receivedAnyDelta) {
          try {
            const fallbackResponse = await aiChatService.sendMessage({
              sessionId,
              message: trimmedText,
              history: historyForRequest,
            });
            const data = fallbackResponse?.data;
            if (data?.sessionId) {
              setSessionId(data.sessionId);
            }

            updateModelMessage(modelId, (current) => ({
              ...current,
              text:
                data?.reply ||
                'Hệ thống đang bận, bạn vui lòng đặt lịch tại trang Đặt lịch tư vấn hoặc gọi 0334841260 nhé.',
              quickReplies: data?.quickReplies ?? INITIAL_QUICK_REPLIES,
              createdConsultation: data?.createdConsultation ?? null,
              thinkingTimeMs: data?.meta?.latencyMs ?? Date.now() - startedAt,
              isStreaming: false,
            }));
            return;
          } catch {
            updateModelMessage(modelId, (current) => ({
              ...current,
              text: 'Hiện chưa kết nối được tới máy chủ tư vấn. Bạn có thể gọi hotline lễ tân **0334841260** (05:30 – 22:30) để được hỗ trợ ngay nhé.',
              quickReplies: INITIAL_QUICK_REPLIES,
              thinkingTimeMs: Date.now() - startedAt,
              isStreaming: false,
            }));
            return;
          }
        }

        updateModelMessage(modelId, (current) => ({
          ...current,
          isStreaming: false,
          thinkingTimeMs: Date.now() - startedAt,
        }));
      } finally {
        clearInterval(elapsedTimer);
        setSending(false);
      }
    },
    [scrollToBottom, sessionId, updateModelMessage],
  );

  const resetChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setSending(false);
    setSessionId(createSessionId());
    setMessages(createInitialMessages());
    setInputValue('');
  }, []);

  const sendText = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) {
        return;
      }
      setInputValue('');
      await submitConversationTurn(messages, trimmed);
    },
    [messages, sending, submitConversationTurn],
  );

  const editMessage = useCallback(
    async (messageIndex: number, newContent: string) => {
      const trimmed = newContent.trim();
      if (!trimmed || sending) {
        return;
      }
      const retainedMessages = messages.slice(0, messageIndex);
      await submitConversationTurn(retainedMessages, trimmed);
    },
    [messages, sending, submitConversationTurn],
  );

  const latestMessage = messages[messages.length - 1];
  const hasUserAsked = messages.some((item) => item.role === 'user');
  const shouldShowQuickReplies = !hasUserAsked || Boolean(latestMessage?.createdConsultation);
  const activeQuickReplies =
    shouldShowQuickReplies &&
    !sending &&
    latestMessage?.role === 'model' &&
    !latestMessage.isStreaming &&
    latestMessage.quickReplies?.length
      ? latestMessage.quickReplies
      : [];

  return {
    isOpen,
    setIsOpen,
    messages,
    inputValue,
    setInputValue,
    sending,
    activeQuickReplies,
    messagesEndRef,
    scrollToBottom,
    resetChat,
    sendText,
    editMessage,
  };
}
