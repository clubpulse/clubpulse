'use client';
// Client wrappers so the dev preview can show the interactive parts. No network calls are made.
import { useState } from 'react';
import { ChatInput } from '@/components/companion/ChatInput';
import { EditProfileView } from '@/components/phase09a/EditProfileView';

export function PreviewComposer({ disabled }: { disabled: boolean }) {
  return <ChatInput onSend={() => {}} disabled={disabled} />;
}

export function PreviewAccountForm() {
  const [full, setFull] = useState('Sample Player A');
  const [display, setDisplay] = useState('Sample Player A');
  return (
    <EditProfileView
      profile={{ email: 'sample.player@example.invalid', primary_sport: 'cricket' }}
      fullName={full} displayName={display} loading={false}
      onFullName={setFull} onDisplayName={setDisplay}
      onSubmit={(e) => e.preventDefault()}
    />
  );
}
