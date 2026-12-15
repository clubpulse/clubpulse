import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import type { AcademyResponse } from '@/lib/academy/service';

const TEAL = '#2DD4BF';
const panel = { padding: 16, borderRadius: 16, background: '#121A36', border: '1px solid rgba(255,255,255,0.12)' } as const;
const eyebrow = { fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' } as const;

// One list row, as in the App Dashboard design: a tinted 38px icon, title and sub, a tag, a chevron.
function Row({ href, icon, title, sub, tag }: { href: string; icon: string; title: string; sub?: string; tag?: string }) {
  return (
    <Link href={href} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', textDecoration: 'none', minHeight: 44 }}>
      <span style={{ flex: 'none', width: 38, height: 38, borderRadius: 11, background: 'rgba(45,212,191,0.14)', display: 'grid', placeItems: 'center', color: TEAL }}><AppIcon name={icon} size={18} stroke={1.8} draw={false} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{title}</span>
        {sub && <span style={{ display: 'block', fontSize: 12, lineHeight: 1.4, color: 'rgba(255,255,255,0.72)', marginTop: 2 }}>{sub}</span>}
      </span>
      {tag && <span style={{ flex: 'none', fontSize: 12, fontWeight: 700, color: TEAL, fontVariantNumeric: 'tabular-nums' }}>{tag}</span>}
      <span style={{ flex: 'none', color: 'rgba(255,255,255,0.72)', display: 'inline-flex' }}><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>
    </Link>
  );
}

function Tile({ href, label, title, sub, color, icon }: { href: string; label: string; title: string; sub: string; color: string; icon: string }) {
  return (
    <Link href={href} className="app-tile" style={{ ['--tile' as string]: color }}>
      <span className="app-tile-label"><span className="app-ico" style={{ display: 'inline-flex' }}><AppIcon name={icon} size={16} stroke={1.9} /></span>{label}</span>
      <span className="app-tile-title">{title}</span>
      <span className="app-tile-sub">{sub}</span>
    </Link>
  );
}

export function Catalogue({ academy }: { academy: AcademyResponse }) {
  const next = academy.next;
  return (
    <section aria-label="Academy" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 980 }}>
      {academy.unavailable && <p role="alert" style={{ ...panel, margin: 0 }}>{academy.unavailable}</p>}

      <div style={{ ...panel, background: 'rgba(45,212,191,0.1)', border: '1px solid rgba(45,212,191,0.45)' }}>
        <div style={{ ...eyebrow, color: TEAL }}>{next.kicker}</div>
        <h2 style={{ margin: '6px 0 0', fontSize: 15, fontWeight: 600, lineHeight: 1.4, fontFamily: 'inherit' }}>{next.title}</h2>
        <p style={{ margin: '4px 0 12px', fontSize: 13, lineHeight: 1.45, color: 'rgba(255,255,255,0.75)' }}>{next.detail}</p>
        <Link href={next.href} className="app-ink-pill" style={{ background: TEAL, color: '#0A1024', marginTop: 0 }}>{next.button}</Link>
      </div>

      {academy.plan && academy.plan.days.length > 0 && (
        <>
          <span className="app-section">This week · {academy.plan.focus}</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {academy.plan.days.slice(0, 4).map((d) => (
              <Row key={d.day} href="/academy/plan" icon="clip" title={d.title} sub={`${d.minutes} min`} tag={`Day ${d.day}`} />
            ))}
          </div>
        </>
      )}

      <div style={{ ...panel, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{academy.level.title} <span style={{ fontWeight: 400, color: 'rgba(255,255,255,0.72)' }}>· {academy.level.passed} of {academy.level.total} lessons passed</span></span>
        <Link href="/academy/progress" className="app-arrow-link" style={{ margin: 0 }}>Your progress</Link>
      </div>

      {academy.assignments.length > 0 && (
        <>
          <span className="app-section">From your coach</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {academy.assignments.slice(0, 2).map((a) => (
              <Row key={a.id} href={a.lessonId ? `/academy/lessons/${a.lessonId}` : '/academy/plan'} icon="clip" title={a.title} tag={a.kind === 'plan' ? 'Plan' : 'Lesson'} />
            ))}
          </div>
        </>
      )}

      <span className="app-section">Lessons and pathways</span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {academy.tracks.map((t) => (
          <Row key={t.key} href={`/academy/tracks/${t.key}`} icon="cap" title={t.title} tag={`${t.done}/${t.total}`} />
        ))}
      </div>

      <div className="app-tiles" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <Tile href="/academy/pathways" label="PATHWAYS" title="Skill pathways" sub="Lesson by lesson" color={TEAL} icon="cap" />
        <Tile href="/academy/play" label="DAILY GAME" title="Play" sub="Quick games, earn Scores" color="#C6FF1A" icon="star" />
        <Tile href="/academy/plan" label="NET PLAN" title="Practice plan" sub="Matched to your fix" color={TEAL} icon="clip" />
        <Tile href="/qualifications" label="QUALIFICATIONS" title="Qualifications log" sub="Club badges and certificates" color="#F0E2BE" icon="shield" />
      </div>

      {academy.coach && <Row href="/academy/coach" icon="users" title="Coach desk" />}

      {academy.juniors.length > 0 && (
        <>
          <span className="app-section">Your juniors</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {academy.juniors.map((j) => <Row key={j.userId} href={`/academy/juniors/${j.userId}`} icon="user" title={j.name} tag="Progress" />)}
          </div>
        </>
      )}
    </section>
  );
}
