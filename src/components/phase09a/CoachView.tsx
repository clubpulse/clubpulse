'use client';

import type { ReactNode } from 'react';
import { Spinner } from '@/components/ui/Spinner';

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
      <div className="p9a-coach">
        <div className="p9a-coach-head">
          <div className="p9a-head">
            <div>
              <h1>Coach AI</h1>
              <p>Personal cricket coaching based on your stats</p>
            </div>
            {messages.length > 0 && (
              <button type="button" className="p9a-ghost" onClick={onNewChat} disabled={sending}>New chat</button>
            )}
          </div>
        </div>
        <div className="p9a-thread" role="log" aria-live="polite" aria-label="Coaching conversation" tabIndex={0}>
          {messages.length === 0 && (
            <div className="p9a-empty">
              <p>Ask anything about your game, fitness or Scores.</p>
              <ul className="p9a-topics" aria-label="Suggested questions">
                {COACH_STARTERS.map((s) => (
                  <li key={s}>
                    <button type="button" className="p9a-topic" onClick={() => onStarter?.(s)}>
                      <span>{s}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`p9a-turn ${m.role === 'user' ? 'p9a-turn-user' : 'p9a-turn-coach'}`}>
              <span className="p9a-who">{m.role === 'user' ? 'You' : 'Coach'}</span>
              <div className="p9a-bubble">{m.content}</div>
            </div>
          ))}
          {sending && <div className="p9a-thinking" role="status"><Spinner /> Coach is thinking…</div>}
          <div ref={bottomRef} />
        </div>
        {notice && <p className="p9a-notice" role="alert">{notice}</p>}
        {composer}
      </div>
    </div>
  );
}
