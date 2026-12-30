import type { ReactNode } from 'react';
import { PublicShell, Band, Wrap, Display, Eyebrow, Btn } from '../..';
import './system.css';

/** Plain message page for a shared link that has nothing to show (not found, not valid, outcome of an invite). */
export function MessagePage({ eyebrow, title, children, cta }: { eyebrow: string; title: string; children?: ReactNode; cta?: { href: string; label: string } }) {
  return (
    <PublicShell>
      <Band tone="carbon" pad="l">
        <Wrap>
          <Eyebrow>{eyebrow}</Eyebrow>
          <Display as="h1" size="l" style={{ maxWidth: '12em' }}>{title}</Display>
          {children ? <div className="pub-prose" style={{ marginTop: 24, fontSize: 'var(--pub-fs-lede)', lineHeight: 1.45 }}>{children}</div> : null}
          {cta ? <div style={{ marginTop: 32 }}><Btn href={cta.href}>{cta.label}</Btn></div> : null}
        </Wrap>
      </Band>
    </PublicShell>
  );
}

/** Frame for a shared public record (a Cricket CV, a badge, a scout list, a live scorecard): public navigation, then the record on Carbon. */
export function RecordFrame({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <PublicShell>
      <Band tone="carbon" pad="m">
        <Wrap>
          <Eyebrow>{eyebrow}</Eyebrow>
          {children}
        </Wrap>
      </Band>
    </PublicShell>
  );
}
