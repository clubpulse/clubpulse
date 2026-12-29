// V8 role workspace for Coach, Parent, Club Admin (and the other non-player roles).
// Each role has its own composition: Coach is a review desk, Parent is a junior and consent record,
// Club Admin is a scorecard of waiting work. Presentation only. Same data, links, permissions and safeguarding.

import Link from 'next/link';
import { AppIcon, iconFor } from '@/components/app/AppIcon';
import { RememberRole } from '@/components/roles/RememberRole';
import { AddPlayerSide } from '@/components/roles/AddPlayerSide';
import { EditorialPhoto, type EditorialSlot } from '@/components/v8/EditorialPhoto';
import type { RolePage, RoleTool } from '@/lib/nav/role-pages';
import type { RoleData } from '@/lib/roles/data';
import '@/components/v8/v8.css';

type Props = { page: RolePage; pages: RolePage[]; name: string; data: RoleData; tools: RoleTool[] };

const PHOTO: Record<string, { slot: EditorialSlot; kicker: string }> = {
  coach: { slot: 'nets', kicker: 'Coach workspace' },
  parent: { slot: 'helmet', kicker: 'Parent workspace' },
  admin: { slot: 'ball', kicker: 'Club workspace' },
  player: { slot: 'nets', kicker: 'Player workspace' },
  volunteer: { slot: 'nets', kicker: 'Club workspace' },
};

function statusState(badge: string) {
  const t = badge.toLowerCase();
  if (t === 'done' || t === 'up to date' || t === 'going') return 'done';
  if (t === 'action' || t === 'needed') return 'action';
  return 'pending';
}

function RoleNav({ pages, current }: { pages: RolePage[]; current: string }) {
  if (pages.length < 2) return null;
  return (
    <nav aria-label="Your pages" className="v8-role-pages">
      {pages.map((p) => (<Link key={p.role} href={p.href} aria-current={p.role === current ? 'page' : undefined}>{p.title}</Link>))}
    </nav>
  );
}

function Stats({ data, label }: { data: RoleData; label: string }) {
  return (
    <dl className="v8-role-stats" aria-label={label}>
      {data.stats.map((s) => (
        <div key={s.label}>
          <dt>{s.label}</dt>
          <dd className="v8-num">{s.value !== undefined ? s.value : s.text}{s.suffix ? <small>{s.suffix}</small> : null}</dd>
          <dd className="v8-role-hint">{s.hint}</dd>
        </div>
      ))}
    </dl>
  );
}

function NextBlock({ data }: { data: RoleData }) {
  const next = data.next ?? { eyebrow: 'Coming up', ...data.nothingNext };
  return (
    <div>
      <div className="v8-section-head"><h2 className="v8-eyebrow">{next.eyebrow}</h2></div>
      <ul className="v8-list">
        <li><Link href={next.href} className="v8-row" data-role-next>
          <span className="v8-row-ico" aria-hidden><AppIcon name="cal" size={20} stroke={1.9} draw={false} /></span>
          <span><strong>{next.title}</strong><small>{next.detail}</small></span>
          <span className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
        </Link></li>
      </ul>
      <p className="v8-role-cta"><Link href={next.href} className="v8-link">{next.cta}</Link></p>
    </div>
  );
}

function RowList({ data, clipList }: { data: RoleData; clipList: boolean }) {
  return (
    <div>
      <div className="v8-section-head"><h2 className="v8-eyebrow">{data.listTitle}</h2></div>
      {data.rows.length === 0 ? (
        <p className="v8-drill">{data.empty}</p>
      ) : (
        <ul className="v8-list">
          {data.rows.map((r, i) => {
            const inner = (
              <>
                <span className={clipList ? 'v8-clip-thumb' : 'v8-row-ico'} aria-hidden>
                  <AppIcon name={clipList ? 'clip' : 'user'} size={clipList ? 18 : 20} stroke={1.9} draw={false} />
                  {clipList ? <small>No still</small> : null}
                </span>
                <span><strong>{r.title}</strong><small>{r.detail}</small></span>
                {r.badge ? <span className="v8-status" data-state={statusState(r.badge)}>{r.badge}</span> : r.href ? <span className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span> : <span />}
              </>
            );
            return <li key={i}>{r.href ? <Link href={r.href} className="v8-row">{inner}</Link> : <div className="v8-row">{inner}</div>}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

function Tools({ page, tools, layout }: { page: RolePage; tools: RoleTool[]; layout: 'grid' | 'list' | 'scorecard' }) {
  return (
    <section aria-label={`${page.title} tools`}>
      <div className="v8-section-head"><h2 className="v8-eyebrow">{layout === 'scorecard' ? 'Club operations' : `Your ${page.title.toLowerCase()} tools`}</h2></div>
      <ul className={`v8-list ${layout === 'grid' ? 'v8-role-tools' : 'v8-role-tools-list'}`}>
        {tools.map((t) => (
          <li key={t.href}><Link href={t.href} className="v8-row">
            <span className="v8-row-ico" aria-hidden><AppIcon name={iconFor(t.label) ?? 'arrow'} size={20} stroke={1.9} draw={false} /></span>
            <span><strong>{t.label}</strong></span>
            <span className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
          </Link></li>
        ))}
      </ul>
    </section>
  );
}

export function RolePageViewV8({ page, pages, name, data, tools }: Props) {
  const photo = PHOTO[page.role] ?? PHOTO.coach;
  const clipList = /clip/i.test(data.listTitle);
  const role = page.role;

  return (
    <div className="v8-today v8-role" data-role={role}>
      <RememberRole role={role} />

      <header className="v8-mast">
        <div className="v8-mast-copy">
          <p className="v8-eyebrow" data-tone="lime">{name}, {page.lead}</p>
          <h1 className="v8-h1">{page.title}</h1>
          <p className="v8-lede">{page.tagline}</p>
          <div className="v8-focus-ctas">
            <Link href={data.action.href} className="v8-btn" data-variant="primary">{data.action.label}</Link>
            <Link href="/dashboard" className="v8-link">Back to Home</Link>
          </div>
        </div>
        <RoleNav pages={pages} current={role} />
      </header>

      {role === 'coach' && (
        <>
          <EditorialPhoto slot={photo.slot} kicker={photo.kicker} />
          <Stats data={data} label="Coaching at a glance" />
          <div className="v8-next v8-role-coach">
            <RowList data={data} clipList={clipList} />
            <NextBlock data={data} />
          </div>
          <Tools page={page} tools={tools} layout="list" />
        </>
      )}

      {role === 'parent' && (
        <>
          <p className="v8-role-note">Consent for each junior is shown on this page. Pending and completed decisions stay separate.</p>
          <RowList data={data} clipList={false} />
          <Stats data={data} label="Family at a glance" />
          <div className="v8-next v8-role-parent">
            <NextBlock data={data} />
            <EditorialPhoto slot={photo.slot} kicker={photo.kicker} />
          </div>
          <Tools page={page} tools={tools} layout="list" />
        </>
      )}

      {role === 'admin' && (
        <>
          <Stats data={data} label="Club scorecard" />
          <div className="v8-role-admin">
            <NextBlock data={data} />
            <RowList data={data} clipList={false} />
          </div>
          {!pages.some((p) => p.role === 'player') && <AddPlayerSide />}
          <Tools page={page} tools={tools} layout="scorecard" />
        </>
      )}

      {role !== 'coach' && role !== 'parent' && role !== 'admin' && (
        <>
          <EditorialPhoto slot={photo.slot} kicker={photo.kicker} />
          <Stats data={data} label="At a glance" />
          <div className="v8-next">
            <NextBlock data={data} />
            <RowList data={data} clipList={clipList} />
          </div>
          <Tools page={page} tools={tools} layout="grid" />
        </>
      )}
    </div>
  );
}
