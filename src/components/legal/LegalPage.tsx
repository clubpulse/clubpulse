import type { ReactNode } from 'react';
import { LegalDoc } from '@/components/public/pages/system/LegalDoc';

export type LegalSection = { heading: string; body: ReactNode };

const CURRENT: Array<[RegExp, string]> = [[/privacy/i, '/privacy'], [/terms/i, '/terms'], [/refund/i, '/refunds'], [/scratch/i, '/scratch-card-rules']];

// Shared layout for the privacy policy, terms, refunds and scratch card rules. Presentation lives in the public design system
// (LegalDoc); the words of every page are passed in unchanged.
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: ReactNode; sections: LegalSection[] }) {
  const current = CURRENT.find(([re]) => re.test(title))?.[1] ?? '';
  return <LegalDoc title={title} updated={updated} intro={intro} sections={sections} current={current} />;
}

export const CONTACT_EMAIL = 'hello@shiftup.club';
