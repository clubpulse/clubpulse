import { orderedSignposts } from '@/lib/support/signposts';

const card = { display: 'grid', gap: 4, padding: 16, borderRadius: 0, border: '1px solid rgba(16,18,17,0.12)', background: '#ffffff', color: '#101211' } as const;

/**
 * Essential support signposting. Static: no account, no consent and no private record is read, so it is safe to show
 * to a signed-out visitor, a locked account and a junior without consent. `age` only changes the order.
 */
export function SupportSignposts({ age = null, headingLevel = 2 }: { age?: number | null; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <div style={{ display: 'grid', gap: 10 }} data-support-signposts="">
      {orderedSignposts(age).map((p) => (
        <section key={p.id} style={card} data-support-id={p.id}>
          <H style={{ margin: 0, fontSize: 17 }}>{p.name}</H>
          <p style={{ margin: 0, fontSize: 13, color: '#3d4440' }}>{p.for}</p>
          {p.href ? (
            <a href={p.href} style={{ color: '#10251E', fontWeight: 700, fontSize: 16, minHeight: 24 }}>{p.how}</a>
          ) : (
            <p style={{ margin: 0, color: '#10251E', fontWeight: 700 }}>{p.how}</p>
          )}
          <p style={{ margin: 0, fontSize: 14, color: '#3d4440' }}>{p.note}</p>
        </section>
      ))}
    </div>
  );
}
