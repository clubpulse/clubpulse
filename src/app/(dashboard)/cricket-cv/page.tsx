import { requireUser } from '@/lib/auth/server';
import { getMyCricketCV } from '@/lib/actions/cricket-cv';
import { getCVShareUrl } from '@/lib/share-urls';
import { CVEditForm } from '@/components/cv/CVEditForm';
import { CricketCVCard } from '@/components/cv/CricketCVCard';
import { Card } from '@/components/ui/Card';
import { CVTabs } from '@/components/cv/CVTabs';
import '@/components/v8/v8.css';

export const metadata = {
  title: 'My Cricket CV',
  description: 'Your shareable cricket profile: stats, badges, qualifications and career history.',
};

export default async function CricketCVPage() {
  await requireUser();

  const result = await getMyCricketCV();

  if (!result.success) {
    return (
      <Card title="Cricket CV unavailable">
        <p className="text-sm text-neutral-400">
          We couldn&apos;t load your Cricket CV ({result.error}). Please try again.
        </p>
      </Card>
    );
  }

  const cv = result.data;
  const shareUrl = cv.profile.share_slug ? getCVShareUrl(cv.profile.share_slug) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page header */}
      <header className="v8-mast">
        <div className="v8-mast-copy">
          <p className="v8-eyebrow" data-tone="lime">Cricket CV</p>
          <h1 className="v8-h1">My Cricket CV</h1>
          <p className="v8-lede">Build your shareable cricket profile - share it with new clubs, coaches or the ECB.</p>
        </div>
        {shareUrl && cv.profile.is_public && (
          <a href={shareUrl} target="_blank" rel="noopener noreferrer" className="v8-btn" data-variant="primary">View public CV</a>
        )}
      </header>

      {/* Tabs: Edit / Preview */}
      <CVTabs cv={cv} />
    </div>
  );
}
