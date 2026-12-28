export function ChatMessage({ role, content }: { role: 'user' | 'assistant'; content: string }) {
  const isUser = role === 'user';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', gap: 4 }}>
      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', color: 'rgba(255,255,255,0.72)' }}>{isUser ? 'You' : 'Coach AI (AI assistant)'}</span>
      <div style={{
        maxWidth: '88%',
        whiteSpace: 'pre-wrap',
        borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        padding: '12px 14px',
        fontSize: '14px',
        lineHeight: 1.5,
        fontFamily: "'Inter', sans-serif",
        background: isUser ? '#FFFFFF' : '#121A36',
        border: isUser ? 'none' : '1px solid rgba(255,255,255,0.12)',
        color: isUser ? '#0A1024' : '#FFFFFF',
      }}>
        {content}
      </div>
    </div>
  );
}
