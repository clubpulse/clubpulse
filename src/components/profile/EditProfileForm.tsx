'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { EditProfileView } from '@/components/phase09a/EditProfileView';
import '@/components/phase09a/p9a.css';
import type { UserProfile } from '@/lib/types/user';

export function EditProfileForm({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, display_name: displayName }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body.error ?? 'Could not save your profile');
        return;
      }
      toast.success('Profile updated');
      router.push('/profile');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <EditProfileView
      profile={profile}
      fullName={fullName}
      displayName={displayName}
      loading={loading}
      onFullName={setFullName}
      onDisplayName={setDisplayName}
      onSubmit={handleSubmit}
      onCancel={() => router.push('/profile')}
    />
  );
}
