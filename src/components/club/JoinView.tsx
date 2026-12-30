import '@/components/phase08c/p8c.css';
import { CodeCard, MemberRow } from '@/components/club/JoinManager';

export type JoinPerson = { userId: string; name: string };

/** Presentation only: join code, invite link and the two member lists. Data, permissions and the 20% saving rule stay in the page and API. */
export function JoinView({ clubId, clubName, code, link, pending, verified }: {
  clubId: string; clubName: string | null; code: string | null; link: string | null; pending: JoinPerson[]; verified: JoinPerson[];
}) {
  return (
    <div className="p8c">
      <header className="p8c-head">
        <h1>Join &amp; invites</h1>
        <p>Share the code or link with members of {clubName ?? 'your club'}. Anyone who uses it is verified and gets the 20% club saving on individual plans.</p>
      </header>
      <section aria-label="Join code and invite link"><CodeCard clubId={clubId} code={code} link={link} /></section>
      <section aria-label="Waiting for approval">
        <h2 className="p8c-h2">Waiting for approval ({pending.length})</h2>
        <div className="p8c-plate">
          {pending.length === 0 ? <p className="p8c-note">Nobody is waiting.</p> : <ul className="p8c-members">{pending.map((r) => <MemberRow key={r.userId} clubId={clubId} userId={r.userId} name={r.name} status="pending" />)}</ul>}
        </div>
      </section>
      <section aria-label="Verified members">
        <h2 className="p8c-h2">Verified members ({verified.length})</h2>
        <div className="p8c-plate">
          {verified.length === 0 ? <p className="p8c-note">No verified members yet.</p> : <ul className="p8c-members">{verified.map((r) => <MemberRow key={r.userId} clubId={clubId} userId={r.userId} name={r.name} status="verified" />)}</ul>}
        </div>
      </section>
    </div>
  );
}
