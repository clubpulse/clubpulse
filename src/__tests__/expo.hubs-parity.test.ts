import { readFileSync } from 'fs';
import { join } from 'path';
import { tabsFor as webTabs, COACH_MENU as webMenu, type HubRole } from '@/lib/nav/hubs';
// The app mirror has no path alias and no emoji icons; load it by relative path.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import { tabsFor as appTabs, COACH_MENU as appMenu } from '../../expo/lib/hubs';
import { tabsFor as footer } from '../../expo/lib/roleTabs';

const strip = (tabs: ReturnType<typeof webTabs>) => tabs.map((t) => ({ key: t.key, label: t.label, web: t.web, owns: t.owns, hideForJunior: t.hideForJunior, segments: t.segments }));

describe('app hubs mirror the website hubs', () => {
  for (const role of ['player', 'coach', 'parent', 'admin'] as HubRole[]) {
    it(`${role}: same tabs and segments`, () => {
      expect(strip(appTabs(role) as never)).toEqual(strip(webTabs(role)));
      expect(strip(appTabs(role, { junior: true }) as never)).toEqual(strip(webTabs(role, { junior: true })));
    });
  }
  it('same Coach menu, with Payouts & Pricing first', () => {
    expect(appMenu).toEqual(webMenu);
    expect(appMenu[0].label).toBe('Payouts & Pricing');
  });
  it('wellness is never on a junior footer and parents have no adult-to-child messaging page', () => {
    expect(appTabs('player', { junior: true }).some((t) => t.key === 'wellness')).toBe(false);
    expect(JSON.stringify(appTabs('parent'))).not.toMatch(/dm|direct/i);
  });
});

describe('app footer', () => {
  it('has five tabs per role, with the v6 names', () => {
    expect(footer('player').map((t) => t.title)).toEqual(['Home', 'Analysis', 'Academy', 'Wellness', 'Community']);
    expect(footer('coach').map((t) => t.title)).toEqual(['Students', 'Reviews', 'Sessions', 'Messages', 'Community']);
    expect(footer('parent').map((t) => t.title)).toEqual(['My Juniors', 'Progress', 'Messages', 'Community', 'Safety']);
  });
  it('Payouts & Pricing opens in the app web view', () => {
    const web = readFileSync(join(process.cwd(), 'expo/app/web.tsx'), 'utf8');
    expect(web).toMatch(/'\/coach'/);
  });
  it('has no in-app purchase or checkout: paid upgrades are web only', () => {
    const files = ['expo/app/web.tsx', 'expo/components/HubScreen.tsx', 'expo/lib/hubs.ts'].map((f) => readFileSync(join(process.cwd(), f), 'utf8')).join('\n');
    expect(files).not.toMatch(/react-native-iap|expo-in-app-purchases|revenuecat|StoreKit|billing-client/i);
  });
});
