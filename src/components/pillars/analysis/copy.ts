/** Analysis page copy. Every statement here is registered in docs/design-v7/phase-2/PRODUCT_CLAIMS_REGISTER.md. */
export const ANALYSIS = {
  metaTitle: 'Cricket Video Analysis | ShiftUp',
  metaDescription: 'Review your cricket technique, identify technical priorities and use video analysis to guide your training.',
  hero: {
    eyebrow: 'Analysis',
    title: 'Understand your technique.',
    lede: 'Review your batting and bowling, identify technical priorities and take them into your next net session.',
    primary: 'Start for free',
    secondary: 'Explore Analysis',
    photo: '/site/photos/02.webp',
    photoAlt: 'A bowler at the point of release in a floodlit net.',
  },
  process: {
    eyebrow: 'The process',
    title: 'From footage to feedback.',
    intro: 'Analysis follows the way you already train.',
    steps: [
      { icon: 'record', title: 'Record', text: 'Capture your technique during a net session.' },
      { icon: 'review', title: 'Review', text: 'Examine your movement and technical observations.' },
      { icon: 'practise', title: 'Practise', text: 'Work on a specific area of your technique.' },
      { icon: 'compare', title: 'Compare', text: 'Record another session and review your progress.' },
    ],
    accuracy: 'Video analysis provides technical observations to support your training. Measurement estimates depend on recording quality, camera position and the available footage.',
  },
  observations: {
    eyebrow: 'Technical observations',
    title: 'Know what to work on.',
    intro: 'Each analysis reviews technical points for the discipline and camera view you recorded, then marks each one against a target range so you can see where to start.',
    sample: 'Illustrative demonstration. A photograph with framing marks, not an analysis result.',
    listLead: 'Examples of the points reviewed',
    photo: '/site/photos/06.webp',
    photoAlt: 'A bowler seen side-on in a net, running through the delivery stride.',
    disciplines: [
      {
        id: 'bowling', label: 'Bowling',
        groups: [
          { view: 'Side-on view', points: ['Front knee brace', 'Arm position at release', 'Forward lean at release', 'Head stability'] },
          { view: 'Front-on view', points: ['Arm height at release', 'Side bend at release', 'Eyes level at release', 'Front foot under the hips'] },
        ],
      },
      {
        id: 'batting', label: 'Batting',
        groups: [
          { view: 'Side-on view', points: ['Front elbow height', 'Knee flex', 'Head position', 'Weight transfer', 'Bat angle from vertical'] },
          { view: 'Front-on view', points: ['Eyes level', 'Head over the front foot', 'Shoulder alignment', 'Balanced base'] },
        ],
      },
    ],
  },
  footage: {
    eyebrow: 'Recording guidance',
    title: 'Get the right footage.',
    lead: 'Position your phone securely, keep it level at chest height and follow the recommended camera angle for your chosen analysis. Make sure your full movement remains within the frame.',
    photo: '/site/photos/15.webp',
    photoAlt: 'A phone on a tripod in a net, framing the pitch.',
    viewsTitle: 'Choose your camera angle',
  },
  compare: {
    eyebrow: 'Progress',
    title: 'Compare your technique over time.',
    intro: 'Record another session and ShiftUp compares the new analysis with your last one of the same kind: the same discipline, camera view and, for batting, the same shot. It describes in plain words what improved, what slipped and what held steady.',
    sample: 'Illustrative demonstration. Example headings only, with no real results.',
    columns: [
      { key: 'improved', title: 'Improved', note: 'Marks that moved towards the target range.' },
      { key: 'steady', title: 'Held steady', note: 'Marks that stayed about the same.' },
      { key: 'slipped', title: 'Slipped', note: 'Marks that moved away from the target range.' },
    ],
    footer: 'The comparison is written from your own marks, so it does not claim an improvement that your results do not show.',
  },
  roles: {
    eyebrow: 'Who it is for',
    title: 'Analysis for players and coaches.',
    players: { title: 'Players', text: 'Record your own sessions, review each analysis and keep your results together so you can see how your technique changes.', link: 'Players', href: '/roles/players' },
    coaches: { title: 'Coaches', text: 'With a confirmed coaching booking in place, a coach can review a player’s technique history and support the work between sessions.', link: 'Coaches', href: '/roles/coaches' },
  },
  cta: {
    title: 'Make your next net session count.',
    text: 'Record one session, review it and choose one area to work on.',
    button: 'Start for free',
  },
} as const;
