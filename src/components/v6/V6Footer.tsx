import { A } from './A';
import { PAGE } from './paths';
import { renderFooter } from './footer.template';

/** The design's SiteFooter. `physics` adds the 100vh falling-letters canvas above the links. */
export function V6Footer({ onHome = false, physics = false }: { onHome?: boolean; physics?: boolean }) {
  const home = onHome ? '#top' : PAGE.home;
  const vals = {
    physics,
    homeHref: home,
    cols: [
      { h: 'Explore', links: [{ t: 'Analysis', href: PAGE.analysis }, { t: 'Academy', href: PAGE.academy }, { t: 'Wellness', href: PAGE.wellness }, { t: 'Community', href: PAGE.community }] },
      { h: 'Who it\'s for', links: [{ t: 'Players', href: PAGE.players }, { t: 'Coaches', href: PAGE.coaches }, { t: 'Parents', href: PAGE.parents }] },
      { h: 'ShiftUp', links: [{ t: 'Home', href: home }, { t: 'Safeguarding', href: PAGE.safeguarding }, { t: 'Scores', href: PAGE.scores }, { t: 'Pricing', href: PAGE.pricing }, { t: 'FAQ', href: PAGE.faq }, { t: 'Sign in', href: PAGE.signIn }] },
    ],
  };
  return renderFooter(vals, { A });
}
