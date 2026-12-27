/** Wellness page copy. Check-in labels, routine blocks and recovery text are read from the real Wellness content at render time. */
export const WELLNESS = {
  metaTitle: 'Cricket Training Readiness & Wellness | ShiftUp',
  metaDescription: 'Reflect on your training readiness and develop habits that support preparation, recovery and wellbeing.',
  hero: {
    eyebrow: 'Wellness',
    title: 'Prepare to perform.',
    lede: 'Understand how you feel before training and develop habits that support your preparation and recovery.',
    primary: 'Start for free',
    photo: '/site/photos/04.webp',
    photoAlt: 'Hands taping a bat handle beside a water bottle, in warm evening light.',
  },
  readiness: {
    eyebrow: 'Check-in',
    title: 'Understand your training readiness.',
    intro: 'A short check-in before training helps you notice how you feel. It is for you to reflect on, not a score or a verdict.',
    native: {
      id: 'app', label: 'In the app',
      lead: 'Three taps, private to you.',
      rows: [
        { label: 'Sleep', options: ['Great', 'OK', 'Poor'] },
        { label: 'Mood', options: ['Good', 'OK', 'Low'] },
        { label: 'Soreness', options: ['Fresh', 'A bit sore', 'Very sore'] },
      ],
      after: 'You then see one line of general advice.',
    },
    web: {
      id: 'web', label: 'On the web',
      lead: 'Four questions on a scale of one to five, where five is always the good end.',
      after: 'You can add a private note if you want to.',
    },
    sample: 'Illustrative demonstration of the questions. Nothing here is a real check-in.',
  },
  more: {
    eyebrow: 'Preparation',
    title: 'Training is more than time in the nets.',
    intro: 'Wellness also covers the habits around a session.',
    items: [
      { icon: 'mind', title: 'Mental skills', text: 'Short exercises for focus, calm and confidence, such as staying with the ball and resetting between deliveries.' },
      { icon: 'list', title: 'Your routine', text: 'A pre-match and pre-net checklist you can build and reuse.' },
      { icon: 'moon', title: 'Recovery and workload', text: 'Guidance on sleep, hydration, cooling down and, for bowlers, how workload builds up.' },
      { icon: 'chat', title: 'Support', text: 'Who you can talk to when something feels like too much.' },
    ],
  },
  reflect: {
    eyebrow: 'Reflection',
    title: 'Reflect on your training and recovery.',
    intro: 'After a few check-ins, your own trend appears so you can see patterns over time, such as how you feel after a heavy week.',
    note: 'Your trend starts after three check-ins.',
  },
  privacy: {
    eyebrow: 'Privacy',
    title: 'Your wellbeing. Your privacy.',
    lines: [
      'Your personal wellness check-ins remain private to you.',
      'Junior players’ personal wellness responses are not shared through the parent progress view.',
    ],
    disclaimer: 'General preparation guidance, not medical advice.',
  },
  informed: {
    eyebrow: 'Decisions',
    title: 'Make informed training decisions.',
    intro: 'Use what you notice to plan the day: warm up well, keep the session lighter or talk to your coach.',
    notTitle: 'What Wellness is not',
    not: [
      'It does not diagnose anything.',
      'It does not predict injury.',
      'It cannot say whether you are medically fit to play.',
    ],
  },
  habits: {
    eyebrow: 'Habits',
    title: 'Build better training habits.',
    text: 'A steady routine is easier to keep than a big plan. Start with one check-in before your next session.',
    button: 'Start for free',
  },
} as const;
