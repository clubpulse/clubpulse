/** FAQ content (Phase 3). Every answer is registered in docs/design-v7/phase-3/PRODUCT_CLAIMS_REGISTER.md. */
import { WELLNESS_PRIVACY } from '../wording';
import { gbp, CLUB_PLAN_FROM } from '../prices';
import { PLANS } from '@/lib/payments/plans';

export type Faq = { id: string; q: string; a: string[]; keywords?: string };
export type FaqGroup = { id: string; title: string; items: Faq[] };

const lowest = gbp(Math.min(...PLANS.map((p) => p.pence)));

export const FAQ_GROUPS: FaqGroup[] = [
  { id: 'getting-started', title: 'Getting started', items: [
    { id: 'free', q: 'Is ShiftUp free to start?', a: ['Yes. You can create a free account as a player, coach or parent. Paid memberships are optional and start from ' + lowest + ' a month.'] },
    { id: 'roles', q: 'Which role should I choose?', a: ['Choose Player to film and review your technique, Coach to review players and set prices for sessions, or Parent to manage approvals for an under-18 player.'] },
    { id: 'platforms', q: 'Where can I use ShiftUp?', a: ['You can use ShiftUp on the web. The daily wellness check-in is also built for the mobile app, where it takes three taps. If you are unsure whether the app is available for your device, contact us.'] },
  ] },
  { id: 'analysis', title: 'Analysis and filming', items: [
    { id: 'film', q: 'What do I need to film?', a: ['A phone is enough. Place it securely, level at chest height, and follow the recommended camera angle for the analysis you choose. Keep your full movement in the frame.'] },
    { id: 'back', q: 'What do I get back?', a: ['Technical observations for the discipline and camera view you recorded. Each point is marked against a target range, so you can see where to start.'] },
    { id: 'accuracy', q: 'How accurate is the analysis?', a: ['Video analysis gives technical observations to support your training. Measurement estimates depend on recording quality, camera position and the footage available. It does not replace a coach.'] },
    { id: 'clips', q: 'Who can see my clips?', a: ['Clips are private by default. A coach can open a player’s analyses once there is a confirmed or completed booking with them.'] },
  ] },
  { id: 'academy', title: 'Academy', items: [
    { id: 'what', q: 'What is in the Academy?', a: ['Short lessons, each with a drill to try and a three-question quiz, plus skill pathways for batting and fielding.'] },
    { id: 'coach-needed', q: 'Do I need a coach to use the Academy?', a: ['No. You can work through lessons and drills on your own.'] },
  ] },
  { id: 'wellness', title: 'Wellness and privacy', items: [
    { id: 'checkin', q: 'What does the wellness check-in ask?', a: ['In the app it asks about sleep, mood and soreness. On the web it uses 1 to 5 scales and also includes stress.'] },
    { id: 'who-sees', q: 'Who can see my wellness responses?', a: [WELLNESS_PRIVACY.public, 'Coaches cannot see individual check-ins or personal notes.'] },
    { id: 'medical', q: 'Is Wellness medical advice?', a: ['No. It is general preparation guidance. It does not diagnose anything or predict injury.'] },
  ] },
  { id: 'parents', title: 'Parents and safeguarding', items: [
    { id: 'approval', q: 'Why does my child need my approval?', a: ['Under-18 accounts need a parent or guardian’s approval. A club admin confirms each new link, and you can pause or withdraw consent at any time.'] },
    { id: 'contact', q: 'Can adults contact my child?', a: ['An adult can contact an under-18 player only when you have approved that contact. You can end an approval at any time.'] },
    { id: 'community', q: 'Can my child use Community?', a: ['No. Community is for adult players and is not open to under-18s.'] },
    { id: 'dbs', q: 'Do coaches need a DBS check?', a: ['A coach needs a valid, in-date DBS check on record for full access. Without one, a coach has limited access: no under-18 students, and under-18 players appear by first name only.'] },
    { id: 'concern', q: 'How do I report a concern?', a: ['Use Report a concern in your account. Reports go to the safeguarding queue of your club. If you are not linked to a club, you are shown ShiftUp’s safeguarding contacts. ShiftUp does not promise a response time. If a child is in immediate danger, call 999.'] },
    { id: 'safety-free', q: 'Do parents pay for safety controls?', a: ['No. Consent, approvals and Report a Concern are free for every parent.'] },
  ] },
  { id: 'memberships', title: 'Memberships and Scores', items: [
    { id: 'billing', q: 'How does billing work?', a: ['Paid memberships are billed month on month. You create your free account first, then continue to checkout, which is taken through Square.'] },
    { id: 'includes', q: 'What does each paid membership include?', a: ['We are confirming exactly what each paid membership adds and will list it on the Pricing page. The features in the comparison there are available to every member.'] },
    { id: 'club-plans', q: 'Are club plans available?', a: ['Not yet. Club plans are planned from ' + CLUB_PLAN_FROM + ' a month. You can register your club’s interest on the Pricing page.'] },
    { id: 'scores', q: 'What is Scores?', a: ['Scores is ShiftUp’s rewards programme. Earning and redemption options are subject to availability and the applicable programme rules.'] },
  ] },
  { id: 'coaches', title: 'Coaches and clubs', items: [
    { id: 'prices', q: 'How do coaches set their prices?', a: ['Coaches keep two price sheets: one for Analysis reviews and one for one-to-one coaching. Each price starts at ' + gbp(1000) + '.'] },
    { id: 'fee', q: 'Who pays the 5% ShiftUp fee?', a: ['By default the coach pays it. Each price sheet can be changed to a 50/50 split, or to the payer covering it.'] },
    { id: 'notes', q: 'Can coaches leave feedback on a clip?', a: ['Yes. A coach can add a written note of up to 500 characters, or a voice note of up to 60 seconds, to a delivery. Notes on under-18 players need a valid DBS check on record.'] },
    { id: 'club', q: 'How can my club get involved?', a: ['Club plans are not yet available. Register your club’s interest on the Pricing page, or use the contact form.'] },
  ] },
];
