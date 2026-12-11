import type { Metadata } from 'next';
import { requireResearchLab } from '@/lib/research-lab/access';
import ThreeDLabLoader from '@/components/research-lab/ThreeDLabLoader';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Research', robots: { index: false, follow: false } };

export default async function Page() {
  await requireResearchLab();
  return <ThreeDLabLoader />;
}
