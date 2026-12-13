export function ChatMessage({ role, content }: { role: 'user' | 'assistant'; content: string }) {
  const isUser = role === 'user';

  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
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
