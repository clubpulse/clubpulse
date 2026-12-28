'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ChatInput } from '@/components/companion/ChatInput';
import { ChatMessage } from '@/components/companion/ChatMessage';
import { ActionLink, UnavailableState } from '@/components/app/kit';

export type DisplayMessage = { role: 'user' | 'assistant'; content: string };

const STARTERS = [
  'How can I score more runs this season?',
  'Give me a 20-minute net session for bowlers',
  'How should I warm up before a match?',
];

export function ChatWindow({
  initialMessages,
  initialConversationId,
  access = 'open',
}: {
  initialMessages: DisplayMessage[];
  initialConversationId: string | null;
  /** 'plan' when the paid-access check says this account needs a plan. The server still makes the final decision. */
  access?: 'open' | 'plan';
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
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100dvh - 11rem)',
      overflow: 'hidden',
      borderRadius: '20px',
      border: '1px solid rgba(255,255,255,0.12)',
      background: '#0A1024',
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255,255,255,0.12)',
        padding: '14px 18px',
      }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: '22px', letterSpacing: '-0.02em', color: '#fff' }}>
            Coach AI
          </h1>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'rgba(255,255,255,0.72)' }}>
            AI assistant. Answers use your recent activity and analyses.
          </p>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={newChat} disabled={sending}>New chat</Button>
        )}
      </div>

      <p style={{ margin: 0, padding: '8px 18px', fontSize: '12px', lineHeight: 1.45, color: 'rgba(255,255,255,0.78)', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
        You are talking to an AI assistant, not a person. It is not medical advice: for an injury or pain, see a physio or your GP.
      </p>

      {/* Messages */}
      <div role="log" aria-label="Conversation with Coach AI" aria-live="polite" style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {access === 'plan' && (
          <UnavailableState title="Coach AI is part of a paid plan" action={<ActionLink href="/plan">See My plan</ActionLink>}>
            Your account does not include it at the moment. Nothing you type here will be sent.
          </UnavailableState>
        )}
        {access === 'open' && messages.length === 0 && (
          <div style={{ marginTop: '24px', textAlign: 'center' }}>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.72)', margin: '0 0 16px' }}>
              Ask anything about your game, fitness or Scores.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => send(starter)}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(198,255,26,0.6)',
                    borderRadius: '999px',
                    padding: '0 14px',
                    minHeight: '44px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#C6FF1A',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s, color 0.15s',
                  }}
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <ChatMessage key={i} role={m.role} content={m.content} />
        ))}
        {sending && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'rgba(255,255,255,0.72)' }}>
            <Spinner /> Coach is thinking…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput onSend={send} disabled={sending || access === 'plan'} />
    </div>
  );
}
