import { APP_URL } from '@/lib/share-urls';
import { MessagePage, RecordFrame } from '@/components/public/pages/system/TokenFrame';
import { Btn } from '@/components/public';
import '@/components/public/pages/system/system.css';
import type { Metadata } from 'next';
import { getPublicCV } from '@/lib/actions/cricket-cv';
import { CricketCVCard } from '@/components/cv/CricketCVCard';
import { PRIMARY_ROLE_LABELS } from '@/lib/types/cricket-cv';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicCV(slug);

  if (!result.success || !result.data) {
    return {
      title: 'Cricket CV',
      description: 'View this player\'s cricket profile on SHIFTUP.',
    };
  }

  const { profile } = result.data;
  const name = profile.display_name ?? 'Cricket Player';
  const role = profile.primary_role ? PRIMARY_ROLE_LABELS[profile.primary_role] : '';
  const description = profile.personal_statement
    ?? (profile.tagline ?? `${name}${role ? ` · ${role}` : ''}: Cricket CV on SHIFTUP`);
  const title = `${name} · Cricket CV`;
  const shareTitle = `${title} | SHIFTUP`;

  return {
    title,
    description,
    openGraph: {
      title: shareTitle,
      description,
      type: 'profile',
      siteName: 'SHIFTUP',
      images: [
        {
          url: profile.avatar_url ?? `${APP_URL}/og-default.png`,
          width: 1200,
          height: 630,
          alt: `${name}'s Cricket CV`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description,
      images: [profile.avatar_url ?? `${APP_URL}/og-default.png`],
    },
  };
}

export default async function PublicCVPage({ params }: Props) {
  const { slug } = await params;
  const result = await getPublicCV(slug);

  if (!result.success || !result.data) {
    return (
      <MessagePage eyebrow="Cricket CV" title="CV not found" cta={{ href: APP_URL, label: 'Go to SHIFTUP' }}>
        <p>This Cricket CV is not public or doesn&apos;t exist. The player may have made it private, or the link may be incorrect.</p>
      </MessagePage>
    );
  }

  const cv = result.data;

  return (
    <RecordFrame eyebrow="Cricket CV">
      <div className="pg-cvframe">
        <CricketCVCard cv={cv} />
        <div style={{ marginTop: 28 }}><Btn href={`${APP_URL}/auth/sign-up`}>Create your Cricket CV</Btn></div>
      </div>
    </RecordFrame>
  );
}
