import Link from 'next/link';
import { Glyph } from '@/components/icons/Glyph';
import type { AcademyResponse } from '@/lib/academy/service';

const card = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '16px 18px' } as const;
const row = { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', textDecoration: 'none', color: 'inherit', padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.08)' } as const;

export function Catalogue({ academy }: { academy: AcademyResponse }) {
  const next = academy.next;
  return (
    <section aria-label="Academy" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {academy.unavailable && <p role="alert" style={card}>{academy.unavailable}</p>}

      <div style={{ ...card, borderColor: 'rgba(239,200,74,0.45)', background: 'rgba(239,200,74,0.08)' }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#EFC84A' }}>{next.kicker}</p>
        <h2 style={{ margin: '6px 0 4px', fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 26, letterSpacing: '-0.03em' }}>{next.title}</h2>
        <p style={{ margin: '0 0 14px', color: 'rgba(255,255,255,0.72)' }}>{next.detail}</p>
        <Link href={next.href} style={{ display: 'inline-block', background: '#EFC84A', color: '#1A1404', fontWeight: 700, textDecoration: 'none', borderRadius: 999, padding: '10px 16px' }}>{next.button}</Link>
      </div>

      <div style={card}>
        <p style={{ margin: 0 }}>
          <strong>{academy.level.title}</strong>
          <span style={{ color: 'rgba(255,255,255,0.65)' }}> · {academy.level.passed} of {academy.level.total} lessons passed</span>
        </p>
        <p style={{ margin: '8px 0 0' }}><Link href="/academy/progress">Your progress</Link></p>
      </div>

      {academy.assignments.length > 0 && (
        <div style={card}>
          <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>From your coach</h2>
          {academy.assignments.slice(0, 2).map((a) => (
            <Link key={a.id} href={a.lessonId ? `/academy/lessons/${a.lessonId}` : '/academy/plan'} style={row}>
              <span>{a.title}</span>
              <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>{a.kind === 'plan' ? 'Plan' : 'Lesson'}</span>
            </Link>
          ))}
        </div>
      )}

      <div style={card}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Lessons</h2>
        {academy.tracks.map((t) => (
          <Link key={t.key} href={`/academy/tracks/${t.key}`} style={row}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Glyph e={t.icon} size={18} />{t.title}</span>
            <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>{t.done}/{t.total}</span>
          </Link>
        ))}
      </div>

      <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <Link href="/academy/pathways">Skill pathways</Link>
        <Link href="/academy/play">Play</Link>
        <Link href="/academy/plan">Practice plan</Link>
        <Link href="/qualifications">Qualifications</Link>
      </p>

      {academy.coach && <p style={{ margin: 0 }}><Link href="/academy/coach">Coach desk</Link></p>}

      {academy.juniors.length > 0 && (
        <div style={card}>
          <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>Your juniors</h2>
          {academy.juniors.map((j) => (
            <Link key={j.userId} href={`/academy/juniors/${j.userId}`} style={row}>
              <span>{j.name}</span>
              <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>Progress</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
