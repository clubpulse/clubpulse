import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { HeroIntro } from '@/components/site/HeroIntro';
import { ScoresView } from '@/components/site/ScoresView';

export const metadata: Metadata = { title: 'Scores', description: 'Players, Coaches and Parents earn Scores through everyday cricket activity. 500 Scores = £1.' };

export default function ScoresPage() {
  return (
    <SiteChrome>
      <HeroIntro eyebrow="SHIFTUP Scores" accent="#C6FF1A" sub={<p className="su-lede">Players, Coaches and Parents earn Scores through everyday cricket activity. 500 Scores = £1, and you can stack them with verified 20% Club savings and promo codes at Square UK checkout.</p>}>
        Turn every session into <span style={{ color: '#C6FF1A' }}>real savings.</span>
      </HeroIntro>
      <ScoresView />
    </SiteChrome>
  );
}
