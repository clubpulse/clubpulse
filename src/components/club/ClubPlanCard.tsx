import Link from 'next/link';
import '@/components/phase09c/p9c.css';

// Clubs do not pay by card here. A club tells us what it needs, we agree a plan and a fixed
// period with it, and we set the platform up to match. This card shows what the club has and
// points to the form.

export function ClubPlanCard({ title, current, children }: {
  title: string;
  /** What the club has now, e.g. "Club plan, to 31 March 2027". Left out when there is nothing yet. */
  current?: string | null;
  children: string;
}) {
  return (
    <section className="p9c-plate p9c-plan" aria-label={title}>
      <div>
        <p className="kicker">{title}</p>
        <p className="now">{current ?? 'Not set up yet'}</p>
      </div>
      <p className="copy">{children}</p>
      <div>
        <Link href="/contact" className="p9c-btn primary">Tell us what your club needs</Link>
      </div>
    </section>
  );
}
