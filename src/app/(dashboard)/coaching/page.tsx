import { PageTitle } from '@/components/app/blocks';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { fetchWallet } from '@/lib/profile/service';
import { totalBalance } from '@/lib/types/scores';
import { getCoachingListings, getMyBookings, getMyCoachingRequests } from '@/lib/actions/coaching';
import { COACHING_TYPE_CONFIG, type CoachingType } from '@/lib/types/coaching';
import { CoachingBrowseView } from '@/components/phase09b/CoachingBrowseView';
import { CoachingCard } from '@/components/coaching/CoachingCard';
import { CreateListingForm } from '@/components/coaching/CreateListingForm';
import { CoachDashboard } from '@/components/coaching/CoachDashboard';
import { BookingsView } from '@/components/phase10c/BookingsView';


export default async function CoachingPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; tab?: string }>;
}) {
  const user = await requireUser();
  const supabase = await createClient();
  const [params, membershipRes, wallet, myBookings, coachRequests] = await Promise.all([
    searchParams,
    supabase
      .from('club_members')
      .select('club_id, role, clubs(name)')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .limit(1)
      .single(),
    fetchWallet(supabase, user.id),
    getMyBookings(),
    getMyCoachingRequests(),
  ]);

  const clubId = membershipRes.data?.club_id as string | undefined;
  const listings = clubId ? await getCoachingListings(clubId) : { success: true as const, data: [] };

  const balance = totalBalance(wallet.success ? wallet.data : null);
  const activeTab = params.tab ?? 'browse';
  const filterType = params.type as CoachingType | undefined;

  const allListings = listings.success ? listings.data : [];
  const filteredListings = filterType
    ? allListings.filter((l) => l.coaching_type === filterType)
    : allListings;

  const upcomingBookings = myBookings.success
    ? myBookings.data.filter((b) => b.status === 'pending' || b.status === 'confirmed')
    : [];
  const pastBookings = myBookings.success
    ? myBookings.data.filter((b) => b.status === 'completed' || b.status === 'cancelled')
    : [];

  const coachingBookings = coachRequests.success ? coachRequests.data : [];
  const isCoach = coachingBookings.length > 0 || (coachRequests.success && coachRequests.data.length > 0);

  // A coach's Sessions tab: the same My Sessions screen as the phone, with no Browse or My Bookings tabs
  if (activeTab === 'coach') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {clubId && <div style={{ alignSelf: 'flex-end' }}><CreateListingForm clubId={clubId} /></div>}
        <CoachDashboard />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', fontFamily: "'Inter', sans-serif" }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <PageTitle>Sessions</PageTitle>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.72)' }}>
            Book 1-on-1 or group sessions with qualified coaches
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {clubId && <CreateListingForm clubId={clubId} />}
        </div>
      </div>

      {/* Tabs: the design's segmented control */}
      {(() => {
        const tabs = [
          { id: 'browse', label: `Browse (${allListings.length})` },
          { id: 'my-bookings', label: `My Bookings (${upcomingBookings.length})` },
          ...(coachingBookings.length > 0 || isCoach ? [{ id: 'coach', label: 'Coach Dashboard' }] : []),
        ];
        return (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`, gap: 4, padding: 4, borderRadius: 14, background: '#121A36', maxWidth: 560 }}>
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <a key={tab.id} href={`/coaching?tab=${tab.id}`} aria-current={active ? 'page' : undefined}
                  style={{ display: 'grid', placeItems: 'center', minHeight: 42, padding: '0 8px', borderRadius: 10, fontSize: 12, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'center', textDecoration: 'none', background: active ? '#C6FF1A' : 'transparent', color: active ? '#0A1024' : 'rgba(255,255,255,0.8)' }}>
                  {tab.label}
                </a>
              );
            })}
          </div>
        );
      })()}

      {/* Browse tab */}
      {activeTab === 'browse' && (
        <CoachingBrowseView
          hasClub={!!clubId}
          count={filteredListings.length}
          chips={[
            { href: '/coaching?tab=browse', label: 'All', active: !filterType },
            ...(Object.keys(COACHING_TYPE_CONFIG) as CoachingType[]).map((t) => ({
              href: `/coaching?tab=browse&type=${t}`, label: COACHING_TYPE_CONFIG[t].label, active: filterType === t,
            })),
          ]}
        >
          {filteredListings.map((listing) => (
            <CoachingCard key={listing.id} listing={listing} userBalance={balance} />
          ))}
        </CoachingBrowseView>
      )}

      {/* My Bookings tab */}
      {activeTab === 'my-bookings' && <BookingsView upcoming={upcomingBookings} past={pastBookings} />}

    </div>
  );
}
