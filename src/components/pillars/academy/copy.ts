/** Academy page copy. Lesson, track and pathway text is read from the real Academy library at render time (see AcademyPage). */
export const ACADEMY = {
  metaTitle: 'Cricket Academy & Training Programmes | ShiftUp',
  metaDescription: 'Develop your cricket skills through structured lessons, practical drills and training programmes.',
  hero: {
    eyebrow: 'Academy',
    title: 'Build your cricket skills.',
    lede: 'Develop your technique through structured lessons, practical drills and regular training.',
    primary: 'Start for free',
    sheetTitle: 'Skill pathways',
    sheetNote: 'Three steps in each pathway.',
    photo: '/site/photos/03.webp',
    photoAlt: 'A cricket ball on the grass beside a row of teal training cones at dusk.',
  },
  fundamentals: {
    eyebrow: 'The library',
    title: 'Develop the fundamentals.',
    intro: 'Short lessons, each with a drill to try and a three-question quiz.',
    lessonTitle: 'Inside a lesson',
    lessonNote: 'This is a real Academy lesson, shown in part.',
  },
  progression: {
    eyebrow: 'Progression',
    title: 'Your training progression.',
    stages: [
      { icon: 'book', title: 'Learn', text: 'Understand the technical fundamentals.' },
      { icon: 'practise', title: 'Practise', text: 'Apply what you learn through targeted drills.' },
      { icon: 'review', title: 'Review', text: 'Assess your technique and identify your next priority.' },
    ],
    pathwayLead: 'Pathways take a skill from beginner to club to advanced level.',
  },
  nets: {
    eyebrow: 'Practice',
    title: 'Take your learning into the nets.',
    intro: 'Every lesson ends with something to go and do, so the time you spend at nets has a purpose.',
    photo: '/site/photos/14.webp',
    photoAlt: 'A cricket ball bouncing beside a training cone on the grass.',
  },
  feedback: {
    eyebrow: 'Analysis and Academy',
    title: 'Turn technical feedback into practice.',
    intro: 'When an Analysis result shows a point to work on, ShiftUp links it to a matching Academy lesson and its drill. These are examples of how technical points connect to lessons.',
    // Real mappings from src/lib/academy/fixit-map.ts (batting). Asserted in tests.
    links: [
      { point: 'Head stability', lessonId: 'skills-grip-stance' },
      { point: 'Front elbow height', lessonId: 'skills-front-foot-drive' },
    ],
    note: 'Each technical point links to one lesson and one drill.',
  },
  habits: {
    eyebrow: 'Habits',
    title: 'Build consistent training habits.',
    items: [
      { icon: 'list', title: 'Short lessons', text: 'Most lessons take two or three minutes to read.' },
      { icon: 'quiz', title: 'A quick check', text: 'Every lesson finishes with a three-question quiz.' },
      { icon: 'check', title: 'See your progress', text: 'Your progress page keeps track of the lessons you have passed.' },
    ],
  },
  cta: {
    title: 'Start your next training programme.',
    text: 'Pick a skill, read a short lesson and take the drill to your next net session.',
    button: 'Start for free',
  },
} as const;
