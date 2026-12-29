import { Glyph } from '@/components/icons/Glyph';
import { PublicShell, Band, Wrap, Display, Eyebrow, Btn } from '@/components/public';
import '@/components/public/pages/system/system.css';
// The page a shared badge links to. It is public and says what the badge is for. It names nobody:
// the link is the same for everyone who earns the badge, so nothing about a member is in it.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BADGE_DEFS, GROUPS, badgeDef } from '@/lib/mobile/badges-logic';

type Props = { params: Promise<{ key: string }> };

export function generateStaticParams() {
  return BADGE_DEFS.map((b) => ({ key: b.key }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const def = badgeDef((await params).key);
  if (!def) return {};
  const title = `${def.title} badge`;
  const description = `${def.how} A SHIFTUP badge for grassroots cricketers.`;
  // The root template already appends " | SHIFTUP" to title. Share cards set their own title, so they name the brand once.
  const shareTitle = `${title} | SHIFTUP`;
  return {
    title,
    description,
    openGraph: { title: shareTitle, description, url: `https://shiftup.club/badge/${def.key}`, siteName: 'SHIFTUP', type: 'website' },
    twitter: { card: 'summary_large_image', title: shareTitle, description },
  };
}

export default async function BadgePage({ params }: Props) {
  const def = badgeDef((await params).key);
  if (!def) notFound();
  const group = GROUPS.find((g) => g.key === def.group)!;

  return (
    <PublicShell>
      <Band tone="forest" pad="l">
        <Wrap>
          <div className="pg-token" style={{ alignItems: 'center' }}>
            <div aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 'min(60vw,240px)', aspectRatio: '1', border: '6px solid var(--pub-lime)', fontSize: 'clamp(72px,12vw,120px)' }}>
              <Glyph e={def.icon} />
            </div>
            <div>
              <Eyebrow>SHIFTUP badge · {group.title}</Eyebrow>
              <Display as="h1" size="l">{def.title}</Display>
              <p className="pub-lede" style={{ marginTop: 20 }}>{def.how}</p>
              <p className="pub-caption" style={{ fontSize: 16, marginTop: 28 }}>SHIFTUP is the app for grassroots cricket clubs: technique, mindset, learning and club life in one place.</p>
              <div style={{ marginTop: 24 }}><Btn href="/">See SHIFTUP</Btn></div>
            </div>
          </div>
        </Wrap>
      </Band>
    </PublicShell>
  );
}
