import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { HeroIntro } from '@/components/site/HeroIntro';
import { FaqAccordion } from '@/components/site/FaqAccordion';

export const metadata: Metadata = { title: 'FAQ', description: 'Answers on sign-up, filming and 3D analysis, safeguarding, pricing, Club 20% savings, Scores and coaching.' };

export default function FaqPage() {
  return (
    <SiteChrome>
      <HeroIntro eyebrow="FAQ" accent="#C6FF1A" sub={<p className="su-lede">Straight answers on sign-up, filming, safeguarding, pricing and coaching.</p>}>
        Questions, <span style={{ color: '#C6FF1A' }}>answered.</span>
      </HeroIntro>
      <FaqAccordion />
    </SiteChrome>
  );
}
