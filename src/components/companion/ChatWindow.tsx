'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChatInput } from '@/components/companion/ChatInput';
import { CoachView } from '@/components/phase09a/CoachView';
import '@/components/phase09a/p9a.css';

export type DisplayMessage = { role: 'user' | 'assistant'; content: string };

export function ChatWindow({
  initialMessages,
  initialConversationId,
}: {
  initialMessages: DisplayMessage[];
  initialConversationId: string | null;
}) {
  const [messages, setMessages] = useState<DisplayMessage[]>(initialMessages);
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function send(text: string) {
    setMessages((current) => [...current, { role: 'user', content: text }]);
    setSending(true);
    try {
      const res = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, conversationId: conversationId ?? undefined }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body.error ?? 'The coach is unavailable right now');
        setMessages((current) => current.slice(0, -1));
        return;
      }
      setConversationId(body.conversationId);
      setMessages((current) => [...current, { role: 'assistant', content: body.reply }]);
    } finally {
      setSending(false);
    }
  }

  function newChat() {
    setMessages([]);
    setConversationId(null);
  }

  return (
    <CoachView
      messages={messages}
      sending={sending}
      onNewChat={newChat}
      onStarter={send}
      bottomRef={bottomRef}
      composer={<ChatInput onSend={send} disabled={sending} />}
    />
  );
}
