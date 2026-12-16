// The Net Lab contest is invisible unless NEXT_PUBLIC_NETLAB_CONTEST_ENABLED is exactly "true" (see src/lib/flags.ts).
// Phase 1 ships behind it: the page 404s, there is no menu link, and the API routes refuse.
import { netLabContestEnabled } from '@/lib/flags';

export const flags = { contest: netLabContestEnabled };
