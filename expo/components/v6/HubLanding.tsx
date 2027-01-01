// The native V6 front page of a footer tab whose pages live on the website (Analysis, Academy, Wellness, and the
// Parent and Admin tabs). It follows the SHIFTUP App Dashboard: top bar, title, one Lime card for the thing to do,
// then every page of that tab as a row. The words on the card come from the server (GET /api/home/cards), the
// rows open the same website pages the tab always had, so nothing is removed. Presentation only.

import { useRouter } from 'expo-router';
import { ActivityIndicator } from '../LogoLoader';
import { useHomeCards } from '../HomeCards';
import { useRoles } from '../../hooks/useRoles';
import { useViewRole } from '../../hooks/useViewRole';
import { cardTarget } from '../../lib/homeCards';
import { tabsFor } from '../../lib/hubs';
import { iconForPage } from '../../lib/pageIcons';
import type { Target } from '../../lib/rolePages';
import { C, Button, CreamCard, LimeCard, List, Note, Page, Section, Tiles, Title, type Row, type TileItem } from './Blocks';
import { View } from 'react-native';
import { COACH_CHAT_ENABLED } from '../../constants/features';

type Extra = {
  title?: string;
  tag?: string;
  /** Which server card leads the page, and what the Lime card calls it. */
  lead?: { key: string; label: string };
  note?: string;
  tiles?: TileItem[];
  buttons?: Array<{ text: string; primary?: boolean; to: Target }>;
  section?: string;
  cream?: { label: string; title: string; body: string; cta: string; web: string; heading: string };
};

const web = (path: string, title: string, camera?: boolean): Target => ({ web: path, title, camera });


/** What each tab adds to its list of pages, by role and tab. */
function extrasFor(role: string, tab: string, go: (t: Target) => void, junior = false): Extra {
  const key = `${role}:${tab}`;
  switch (key) {
    case 'player:analysis':
      return {
        title: 'Analysis', tag: 'NET LAB · EARLY ACCESS',
        lead: { key: 'fix', label: 'PRIORITY FIX' },
        buttons: [
          { text: 'Film or upload a clip', primary: true, to: web('/analyse', 'Analyse', true) },
          { text: 'Request a paid Coach Clip Review', to: web('/coaching', 'Coaches') },
        ],
        tiles: [
          { label: 'LATEST FIX', title: 'Before and after', sub: 'One fix at a time', color: C.amber, icon: 'flag-outline', onPress: () => go({ screen: '/clear-fix' }) },
        ],
        section: 'Analysis tools',
      };
    case 'player:academy':
      return {
        title: 'Academy',
        lead: { key: 'score', label: 'THIS WEEK' },
        buttons: [{ text: 'Open the levels', primary: true, to: web('/academy', 'Academy') }],
        tiles: [
          { label: 'PATHWAY', title: 'Your pathway', sub: 'Lessons in order', color: C.teal, icon: 'trail-sign-outline', onPress: () => go({ screen: '/academy-pathways' }) },
          { label: 'DAILY GAME', title: 'Play today', sub: 'Earn Scores', color: C.pink, icon: 'game-controller-outline', onPress: () => go({ screen: '/scores-games' }) },
          // Chatting with your own coach: behind its switch, and never shown to a junior
          ...(COACH_CHAT_ENABLED && !junior ? [{ label: 'ASK MY COACH', title: 'Ask my coach', sub: 'Message your own coach', color: C.blue, icon: 'chatbubble-outline' as TileItem['icon'], onPress: () => go({ screen: '/ask-coach' }) }] : []),
        ],
        section: 'Lessons and pathways',
      };
    case 'player:wellness':
      return {
        title: 'Check-in',
        lead: { key: 'checkin', label: 'DAILY CHECK-IN' },
        note: junior ? 'Parent can download a summary · Notes never printed' : 'Private by default · Notes never shared',
        section: 'Wellness',
        cream: { label: 'SUPPORT', title: 'Talk to someone', body: 'Help and support, whenever you need it.', cta: 'Open support', web: '/wellness/support', heading: 'Support' },
      };
    case 'parent:progress':
      return { title: 'Progress', lead: { key: 'week', label: "CHILD'S WEEK" }, section: 'Progress' };
    case 'parent:messages':
      return { title: 'Messages', lead: { key: 'alerts', label: 'ALERTS' }, section: 'Messages' };
    case 'parent:community':
      return { title: 'Community', section: 'Community' };
    case 'admin:members':
      return { title: 'Members', lead: { key: 'progress', label: 'CLUB PROGRESS' }, section: 'Members' };
    case 'admin:coaches':
      return { title: 'Coaches', section: 'Coaches' };
    default:
      return {};
  }
}

export function HubLanding({ tab }: { tab: string }) {
  const router = useRouter();
  const { active, isJunior } = useRoles();
  const { role } = useViewRole(active);
  const { cards, load } = useHomeCards(role);
  const hub = tabsFor(role ?? 'player', { junior: isJunior }).find((t) => t.key === tab);
  if (!hub || !role) return <Page bar top><ActivityIndicator color={C.lime} /></Page>;

  const go = (to: Target) => {
    if ('screen' in to) router.push(to.screen as never);
    // Academy pages open inside the Academy tab, so the footer stays and Back returns to the list
    else router.push({ pathname: tab === 'academy' && to.web.startsWith('/academy') ? '/(tabs)/learn/web' : '/web', params: { path: to.web, title: to.title, camera: to.camera ? '1' : '0' } } as never);
  };
  const extra = extrasFor(role, tab, go, isJunior);
  const lead = extra.lead ? cards?.find((c) => c.key === extra.lead!.key) ?? null : null;
  const leadTarget = lead ? cardTarget(lead.href) : null;
  const pages = hub.segments.length > 0 ? hub.segments.map((s) => ({ label: s.label, path: s.web })) : [{ label: hub.label, path: hub.web }];
  const rows: Row[] = pages.map((p) => ({
    key: p.path, title: p.label, sub: hub.segments.length > 0 ? undefined : 'Open the full page', color: hub.color, icon: iconForPage(p.path) as Row['icon'],
    onPress: () => go(web(p.path, p.label, tab === 'analysis' && p.path.startsWith('/analyse'))),
  }));

  return (
    <Page bar top onRefresh={load}>
      <Title title={extra.title ?? hub.label} tag={extra.tag} />
      {extra.lead && !cards && <ActivityIndicator color={C.lime} />}
      {lead && <LimeCard label={extra.lead!.label} title={lead.headline} body={lead.detail || undefined} cta={leadTarget ? lead.cta : undefined} onPress={leadTarget ? () => go(leadTarget) : undefined} />}
      {extra.buttons?.map((b) => <Button key={b.text} text={b.text} primary={b.primary} onPress={() => go(b.to)} />)}
      {extra.tiles && <Tiles items={extra.tiles} />}
      {extra.note && <Note text={extra.note} />}
      <Section title={extra.section ?? hub.label} />
      <List items={rows} />
      {extra.cream && <CreamCard label={extra.cream.label} title={extra.cream.title} body={extra.cream.body} cta={extra.cream.cta} onPress={() => go(web(extra.cream!.web, extra.cream!.heading))} />}
      <View />
    </Page>
  );
}
