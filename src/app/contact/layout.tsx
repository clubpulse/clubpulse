import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Bring SHIFTUP to your club. Tell us what your club needs and we will reply within 2 working days.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
