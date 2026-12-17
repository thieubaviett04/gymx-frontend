'use client';

import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAiConsultationChat } from '@/lib/hooks';
import AiChatHeader from './AiChatHeader';
import AiChatInput from './AiChatInput';
import AiMessage from './AiMessage';
import UserMessage from './UserMessage';

export default function AiChatWidget() {
  const {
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
  } = useAiConsultationChat();

  return (
    <div className="fixed bottom-5 right-5 z-40 font-sans">
      {isOpen ? (
        <div
          role="dialog"
          aria-label="Trợ lý AI GymX"
          className="w-[calc(100vw-2rem)] sm:w-[475px] h-[540px] max-h-[82vh] bg-white border border-[#CBD5E1] shadow-2xl flex flex-col"
        >
          <AiChatHeader onReset={resetChat} onClose={() => setIsOpen(false)} />

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-white [scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#CBD5E1]">
            {messages.map((item, messageIndex) =>
              item.role === 'user' ? (
                <UserMessage
                  key={item.id}
                  content={item.text}
                  disabled={sending}
                  onEditSubmit={(updatedContent) =>
                    void editMessage(messageIndex, updatedContent)
                  }
                />
              ) : (
                <AiMessage
                  key={item.id}
                  content={item.text}
                  createdConsultation={item.createdConsultation}
                  thinkingTimeMs={item.thinkingTimeMs}
                  isStreaming={item.isStreaming}
                  statusText={item.statusText}
                  animateReveal={item.animateReveal}
                  onRevealProgress={scrollToBottom}
                />
              ),
            )}

            {activeQuickReplies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeQuickReplies.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => void sendText(suggestion)}
                    className="h-auto px-2.5 py-1.5 rounded-none bg-white border border-[#CBD5E1] hover:border-[#064343] hover:bg-[#F0FDFA] text-[12px] text-[#0F172A] text-left cursor-pointer"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <AiChatInput
            value={inputValue}
            disabled={sending}
            onChange={setInputValue}
            onSubmit={(rawText) => void sendText(rawText)}
          />
        </div>
      ) : (
        <Button
          type="button"
          variant="secondary"
          onClick={() => setIsOpen(true)}
          className="h-12 px-4 rounded-none bg-[#064343] hover:bg-[#0D6E6E] border border-[#2DD4BF]/60 text-white flex items-center gap-2.5 shadow-xl cursor-pointer"
          aria-label="Mở Trợ lý AI tư vấn GymX"
        >
          <MessageSquare className="w-4 h-4 text-[#2DD4BF]" />
          <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] font-heading">
            TRỢ LÝ AI
          </span>
        </Button>
      )}
    </div>
  );
}
