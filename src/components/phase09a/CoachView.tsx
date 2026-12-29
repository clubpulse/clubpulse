'use client';

import type { ReactNode } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import '@/components/v8/v8.css';

export type CoachMessage = { role: 'user' | 'assistant'; content: string };

export const COACH_STARTERS = [
  'How can I score more runs this season?',
  'Give me a 20-minute net session for bowlers',
  'What should I eat before a match?',
];

/** Presentation of the Coach AI conversation. All behaviour (sending, history, errors) stays in ChatWindow. */
export function CoachView({
  messages, sending, onNewChat, onStarter, composer, notice, bottomRef,
}: {
  messages: CoachMessage[];
  sending: boolean;
  onNewChat?: () => void;
  onStarter?: (text: string) => void;
  composer: ReactNode;
  notice?: string;
  bottomRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <div className="p9a">
      <div className="p9a-coach v8-coach">
        <aside className="v8-coach-rail">
          <p className="v8-eyebrow" data-tone="lime">AI coaching</p>
          <h1 className="v8-h1">Coach AI</h1>
          <p className="v8-lede">Personal cricket coaching based on your stats. Written by AI, so check anything important with your coach.</p>
          {messages.length > 0 && (
            <button type="button" className="v8-btn" data-variant="secondary" onClick={onNewChat} disabled={sending}>New chat</button>
          )}
          {messages.length === 0 && (
            <div className="v8-coach-starters">
              <h2 className="v8-eyebrow">Ask about</h2>
              <ul className="v8-list" aria-label="Suggested questions">
                {COACH_STARTERS.map((s) => (
                  <li key={s}>
                    <button type="button" className="v8-row v8-coach-topic" onClick={() => onStarter?.(s)}>
                      <span className="v8-row-ico" aria-hidden />
                      <span><strong>{s}</strong></span>
                      <span className="v8-row-go" aria-hidden><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
        <section className="v8-coach-main" aria-label="Conversation">
          <div className="p9a-thread v8-coach-thread" role="log" aria-live="polite" aria-label="Coaching conversation" tabIndex={0}>
            {messages.length === 0 && <p className="v8-coach-blank">Ask anything about your game, fitness or Scores.</p>}
            {messages.map((m, i) => (
              <div key={i} className={`p9a-turn ${m.role === 'user' ? 'p9a-turn-user' : 'p9a-turn-coach'}`}>
                <span className="p9a-who">{m.role === 'user' ? 'You' : 'Coach AI'}</span>
                <div className="p9a-bubble">{m.content}</div>
              </div>
            ))}
            {sending && <div className="p9a-thinking" role="status"><Spinner /> Coach is thinking…</div>}
            <div ref={bottomRef} />
          </div>
          {notice && <p className="p9a-notice" role="alert">{notice}</p>}
          {composer}
        </section>
      </div>
    </div>
  );
}
