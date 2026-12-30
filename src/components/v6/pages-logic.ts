/* eslint-disable */
// @ts-nocheck
/* View-model logic for FAQ, Safeguarding, Scores and Pricing, lifted from the design (renderVals) with state passed in. */
import { SUSite } from "./site-content";
import { SCORES_PER_GBP } from "@/lib/types/scores";

export function faqVals(s, set) {

    const G = [
      ['Getting started and sign-up', [
        ['Is SHIFTUP free to start?', 'Yes. Create a free account on the web or in the app. Upgrade only if and when you want more.'],
        ['Can one account have more than one role?', 'Yes. Choose Player, Coach and Parent in any combination at sign-up, and switch roles in one tap in the app.']]],
      ['Filming and 3D analysis', [
        ['What do I need to film?', 'Just your phone camera. No wearables or sensors. Prop it up side on, level at chest height, with your whole action in frame.'],
        ['What do I get back?', 'A 2D clip with a pose overlay, a 3D replay you can view from any angle, and one priority fix to work on first.'],
        ['Who can see my clips?', 'Your clips are private by default. They are only shared with coaches you choose.']]],
      ['Safeguarding and juniors', [
        ['How are junior accounts protected?', 'Junior accounts need verified parent approval. Parents decide community access, which is off by default, and approve any coach outreach.'],
        ['Can coaches message my child directly?', 'No. There is no direct adult-to-child messaging. Every message to a junior routes through the verified parent or club admin, and every coach is DBS verified.'],
        ['Do parents pay for safety controls?', 'Never. Consent, approvals and Report a Concern are always free.']]],
      ['Pricing, Club 20% and Scores', [
        ['How does billing work?', 'Paid plans are month on month through Square UK. Cancel anytime. Create your free account first, then continue to Square checkout. Your plan unlocks instantly.'],
        ['How does the Club 20% saving work?', 'It is verified at sign-up through your club invite link, club code or club admin approval, and ends if the club plan ends or you leave the club.'],
        ['Can I combine savings?', 'Yes. The verified club saving stacks with promo codes and Scores in this order: base price, minus 20% club, minus promo code, minus Scores. 100 Scores = £1, and the total never goes below £0.']]],
      ['Coaches and small-group sessions', [
        ['How do coaches set prices?', 'Coaches keep two price sheets, one for Analysis reviews and one for 1-to-1 coaching. Every price has a £10 minimum, with a suggested UK guide shown alongside.'],
        ['Who pays the 5% SHIFTUP fee?', 'By default the coach pays it. Coaches can switch any sheet to a 50 / 50 split or to the parent or player paying it.'],
        ['What are small-group sessions?', 'Fixed-price sessions listed by SHIFTUP. Spots are paid upfront and refunded in full if minimum numbers are not met.']]]];
    const accents = ['#C6FF1A', '#FBBF24', '#2DD4BF', '#F472B6', '#60A5FA'];
    return { groups: G.map(([title, qs], gi) => ({ title, qs: qs.map(([q, a], qi) => { const k = gi + '-' + qi, on = s.open === k; return { q, a, openStr: String(on), go: () => set({ open: on ? null : k }), rot: on ? '180deg' : '0deg', rows: on ? '1fr' : '0fr', c: accents[gi] }; }) })) };
  
}

export function safeVals(s, set) {

    return { items: [
      { t: 'Verified parent approval', b: 'Junior accounts need verified parent sign-off. Parents control community access, which is off by default, and approve any coach outreach.', d: 'M16 11l2 2 4-4M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2' },
      { t: 'No direct adult-to-child messaging', b: 'All communication with juniors routes through the verified parent or the club admin. There are no private adult-to-junior chats.', d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM9 9l6 6M15 9l-6 6' },
      { t: 'Age-banded spaces', b: 'Junior spaces stay strictly age-banded and separate from senior spaces.', d: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
      { t: 'DBS-verified coaches only', b: 'Every marketplace coach passes DBS verification before they appear in search or take a booking.', d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5' },
      { t: 'Private clips, no junior wellness pressure', b: 'Uploaded clips stay private unless shared. Junior Wellness is age-appropriate and subject to applicable parental consent and safeguarding controls.', d: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4' },
      { t: 'Report a concern', b: 'One tap, always free. Reports go to the club safeguarding officer and SHIFTUP Admin.', d: 'M4 22V4M4 4h13l-2 4 2 4H4' }] };
  
}

export function scoresVals(s, set) {

    
    const D = { clip: 'M4 5h16v14H4zM10 9l5 3-5 3z', cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', fire: 'M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z', user: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5', cal: 'M4 5h16v15H4zM4 9h16M9 3v4M15 3v4', link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1', chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' };
    const E = {
      players: [['Film and upload a clip', '+50 per clip', D.clip], ['Finish Academy lessons and Net Lab drills', '+40 per lesson', D.cap], ['Join Net Challenges', '+100 per challenge', D.star], ['Keep a weekly training streak', '+75 per week', D.fire], ['Invite teammates', '+250 per friend', D.user]],
      coaches: [['Complete clip reviews on time', '+100 per review', D.clip], ['Deliver 1-to-1 and small-group sessions', '+80 per session', D.cal], ['Keep DBS and profile up to date', '+150 per renewal', D.shield], ['Refer clubs or players', '+250 per referral', D.user]],
      parents: [['Link junior accounts', '+200 per junior', D.link], ['Stay active in Club and Parents spaces', '+20 per post', D.chat], ['Refer club families', '+250 per family', D.user]] };
    const base = 1380, f = n => '£' + (n / SCORES_PER_GBP).toFixed(2), c = n => n.toLocaleString('en-GB');
    const T = [['Free', 1], ['Pro', 2], ['Elite', 3], ['Legend', 4]];
    return {
      roleTabs: [['players', 'Players'], ['coaches', 'Coaches'], ['parents', 'Parents']].map(([k, label]) => { const on = s.role === k; return { label, sel: String(on), go: () => set({ role: k }), bg: on ? '#C6FF1A' : 'transparent', fg: on ? '#0A1024' : 'rgba(255,255,255,.85)' }; }),
      earn: E[s.role].map(([t, pts, d]) => ({ t, pts, d })),
      monthNote: 'An active month: 8 clips, 12 lessons, 2 Net Challenges and a 4-week streak earns ' + c(base) + ' base Scores. Your plan multiplies it.',
      tiers: T.map(([name, m]) => { const legend = name === 'Legend'; return { name, mult: m + 'x', scores: c(base * m), gbp: f(base * m), bg: legend ? '#0A1024' : '#FFFFFF', fg: legend ? '#FFFFFF' : '#0A1024', border: legend ? '#0A1024' : 'rgba(10,16,36,.12)', muted: legend ? 'rgba(255,255,255,.8)' : 'rgba(10,16,36,.75)', line: legend ? 'rgba(255,255,255,.15)' : 'rgba(10,16,36,.12)', chipBg: legend ? '#C6FF1A' : '#0A1024', chipFg: legend ? '#0A1024' : '#F0E2BE' }; }),
      order: [{ n: '01', t: 'Base price' }, { n: '02', t: 'Minus 20% club' }, { n: '03', t: 'Minus promo code' }, { n: '04', t: 'Minus Scores' }]
    };
  
}

export function pricingVals(s, set) {

    
    const pr = SUSite ? SUSite.pricingFor(s.role) : { cards: [], foot: [] };
    const club = s.club;
    const disc = p => { const n = parseFloat(String(p).replace('£', '')); return n > 0 ? '£' + (Math.round(n * 80) / 100).toFixed(2) : p; };
    return {
      roleTabs: [['players', 'Players'], ['coaches', 'Coaches'], ['parents', 'Parents']].map(([k, label]) => { const on = s.role === k; return { label, sel: String(on), go: () => set({ role: k }), bg: on ? '#C6FF1A' : 'transparent', fg: on ? '#0A1024' : 'rgba(255,255,255,.85)' }; }),
      showClub: true, clubNoteVis: 'visible',
      isClubs: s.top === 'clubs', isIndividuals: s.top !== 'clubs',
      topTabs: [['individuals', 'Individuals'], ['clubs', 'Clubs']].map(([k, label]) => { const on = s.top === k; return { label, sel: String(on), go: () => { set({ top: k }); window.scrollTo({ top: 0, behavior: 'smooth' }); }, fg: on ? '#FFFFFF' : 'rgba(255,255,255,.7)', line: on ? '#C6FF1A' : 'transparent' }; }),
      clubHref: 'mailto:clubs@shiftup.club?subject=Register%20club%20interest',
      clubFeatures: [{ t: 'Verified 20% member savings', b: 'Every member saves 20% on any individual plan: Players, Coaches and Parents.' }, { t: 'Club safeguarding tools', b: 'Parent consent tracking, DBS status for coaches and one-tap Report a Concern to your safeguarding officer.' }, { t: 'Club admin tools', b: 'Invite links and club codes, member approvals and squad management in one place.' }].map((f, i) => Object.assign({ line: i ? 'rgba(255,255,255,.1)' : 'transparent' }, f)),
      clubStr: String(s.club), toggleClub: () => set({ club: !s.club }),
      trackBg: s.club ? '#C6FF1A' : 'rgba(255,255,255,.2)', knobX: s.club ? '21px' : '3px', knobBg: s.club ? '#0A1024' : '#FFFFFF',
      plans: pr.cards.map(c => { const paid = parseFloat(String(c.price).replace('£', '')) > 0; return Object.assign({}, c, { shown: club && paid ? disc(c.price) : c.price, href: 'SHIFTUP%20Sign%20Up.dc.html' + (paid ? '?plan=' + encodeURIComponent(c.name.toLowerCase().replace(/\s+/g, '-')) : ''), wasVis: club && paid ? 'visible' : 'hidden' }); }),
      foot: (pr.foot || []).concat(['Paid plans: create your free account first, then continue to Square UK checkout. Upgrades unlock instantly. Signed-in users go straight to checkout.'])
    };
  
}
