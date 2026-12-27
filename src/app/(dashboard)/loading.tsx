import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';

// Shown at once, inside the shell, while the next page is fetched. It also lets Next prefetch every dashboard page up
// to this point, so a click on the sidebar paints the skeleton immediately instead of waiting for the server.

export default function Loading() {
  return <AppRouteSkeleton />;
}
