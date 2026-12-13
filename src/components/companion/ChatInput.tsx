'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { MAX_MESSAGE_LENGTH } from '@/lib/ai/companion-limits';

export function ChatInput({ onSend, disabled }: { onSend: (text: string) => void; disabled: boolean }) {
  const [text, setText] = useState('');

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form onSubmit={submit} style={{ borderTop: '1px solid rgba(255,255,255,0.12)', padding: '12px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minHeight: '52px', padding: '4px 8px 4px 16px', borderRadius: '26px', background: '#121A36', border: '1px solid rgba(198,255,26,0.35)' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6FF1A" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M4 5h16v11H9l-5 4zM8 10h8M8 13h5" /></svg>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Ask your coach anything…"
          aria-label="Message your coach"
          style={{ flex: 1, resize: 'none', minHeight: '44px', maxHeight: '128px', border: 0, background: 'transparent', padding: '12px 0', fontSize: '14px', color: '#fff', fontFamily: "'Inter', sans-serif", outline: 'none' }}
        />
        <button type="submit" aria-label="Send" disabled={disabled || !text.trim()} style={{ flex: 'none', width: '44px', height: '44px', borderRadius: '50%', border: 0, background: '#C6FF1A', color: '#0A1024', display: 'grid', placeItems: 'center', cursor: 'pointer', opacity: disabled || !text.trim() ? 0.5 : 1 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
    </form>
  );
}
