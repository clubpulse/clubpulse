import type { Metadata } from 'next';
import { NotFoundView } from '@/components/public/pages/system/NotFoundView';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'That page does not exist. Head back to the SHIFTUP home page.',
  robots: { index: false, follow: false },
};

// Next serves this with a 404 status for any route that does not exist.
export default function NotFound() {
  return <NotFoundView />;
}
