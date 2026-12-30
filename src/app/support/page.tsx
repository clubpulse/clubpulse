import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { SupportView } from '@/components/public/pages/system/SupportView';

export const metadata: Metadata = {
  title: 'Support and safeguarding',
  description: 'Who to contact if you are worried about yourself or a child. Free, open to everyone, no account needed.',
};

// Public. No sign-in, no consent and no personal data: this page must work for a visitor who is signed out, a junior
// whose account is waiting for a parent, and a locked account.
export default function SupportPage() {
  return <PublicShell flush><SupportView /></PublicShell>;
}
