import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { UploadConsentView } from '@/components/public/pages/system/UploadConsentView';

export const metadata: Metadata = {
  title: 'Upload consent',
  description: 'The confirmations everyone makes before a clip is uploaded to SHIFTUP, and why we ask for them.',
};

export default function UploadConsentPage() {
  return <PublicShell flush><UploadConsentView /></PublicShell>;
}
