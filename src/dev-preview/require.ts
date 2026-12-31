import { notFound } from 'next/navigation';
import { devPreviewAllowed } from '@/dev-preview/gate';

// Pages and the layout both call this. Next.js renders a layout and its page together, so a layout-only
// notFound() still lets the page serialise preview fixtures into the 404 body.
export function requireDevPreview(): void {
  if (!devPreviewAllowed(process.env)) notFound();
}
