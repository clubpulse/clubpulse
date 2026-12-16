// The six Wellness sections on the phone. A mirror of src/lib/wellness/v1.ts (SECTIONS and the cream card), kept in
// step by src/__tests__/expo.wellness-parity.test.ts. The app has no path alias, so the words are repeated here.
export type WellnessSection = { key: string; title: string; route: string; note: string };

export const SECTIONS: WellnessSection[] = [
  { key: 'overview', title: 'Overview', route: '/(tabs)/wellness/overview', note: "Today's check-in and your trend" },
  { key: 'skills', title: 'Mental Skills', route: '/(tabs)/wellness/skills', note: 'Six one-minute skills' },
  { key: 'routine', title: 'My Routine', route: '/(tabs)/wellness/routine', note: 'Your pre-match and pre-net checklist' },
  { key: 'recovery', title: 'Recovery and workload', route: '/(tabs)/wellness/recovery', note: 'Rest, workload and red flags' },
  { key: 'fitness', title: 'Fitness', route: '/(tabs)/wellness/fitness', note: 'Four cricket sessions' },
  { key: 'support', title: 'Support', route: '/(tabs)/wellness/support', note: 'People you can talk to' },
];

export const SUPPORT_CARD = {
  title: 'Need to talk to someone?',
  body: 'You do not have to wait until things are bad. Pick a person or a service and talk.',
  button: 'See Support',
};
