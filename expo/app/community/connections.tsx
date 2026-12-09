import { Redirect } from 'expo-router';

// This screen is now part of Partnerships. The old address still opens the right view.
export default function Old() {
  return <Redirect href="/community/partnerships?view=mine" />;
}
