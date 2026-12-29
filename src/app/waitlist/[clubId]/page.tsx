import { createClient } from '@/lib/supabase/server';
import { JoinForm } from '@/components/waiting-list/JoinForm';
import { PublicShell, Band, Wrap, Display, Eyebrow } from '@/components/public';
import { MessagePage } from '@/components/public/pages/system/TokenFrame';
import '@/components/public/pages/system/system.css';

interface PageProps {
  params: Promise<{ clubId: string }>;
}

export default async function WaitlistJoinPage({ params }: PageProps) {
  const { clubId } = await params;
  const supabase = await createClient();

  const { data: club } = await supabase
    .from('clubs')
    .select('id, name')
    .eq('id', clubId)
    .maybeSingle();

  const { count: waitingCount } = await supabase
    .from('waiting_list')
    .select('*', { count: 'exact', head: true })
    .eq('club_id', clubId)
    .eq('status', 'waiting');

  if (!club) {
    return <MessagePage eyebrow="Waiting list" title="Club not found"><p>This link may be incorrect or the club has moved.</p></MessagePage>;
  }

  const waiting = waitingCount ?? 0;
  return (
    <PublicShell>
      <Band tone="carbon" pad="l">
        <Wrap>
          <div className="pg-token">
            <div>
              <Eyebrow>Join our Waiting List</Eyebrow>
              <Display as="h1" size="l">{club.name}</Display>
              {waiting > 0 && (
                <p className="pub-lede" style={{ marginTop: 20 }}><strong style={{ fontVariantNumeric: 'tabular-nums' }}>{waiting}</strong>{' '}player{waiting === 1 ? '' : 's'} currently waiting</p>
              )}
              <ul className="pg-facts" style={{ listStyle: 'none', padding: 0, margin: '32px 0 0' }}>
                <li style={{ padding: '14px 0', borderBottom: '1px solid var(--band-rule)' }}>Earn Scores while you wait</li>
                <li style={{ padding: '14px 0', borderBottom: '1px solid var(--band-rule)' }}>500 Scores joining bonus</li>
              </ul>
            </div>
            <div className="pg-form" style={{ background: 'var(--pub-graphite)', color: 'var(--pub-ivory)', borderTopColor: 'var(--pub-lime)' }}>
              <JoinForm clubId={club.id} clubName={club.name} />
            </div>
          </div>
        </Wrap>
      </Band>
    </PublicShell>
  );
}
