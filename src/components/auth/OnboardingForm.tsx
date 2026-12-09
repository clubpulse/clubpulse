'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ageOn, isPlausibleDob } from '@/lib/community/age';

type Role = 'player' | 'volunteer' | 'parent' | 'coach';

const ALL_ROLES: { value: Role; label: string; desc: string }[] = [
  { value: 'player', label: 'Player', desc: 'I play cricket and want to earn Scores' },
  { value: 'volunteer', label: 'Volunteer', desc: 'I help run and support the game' },
  { value: 'parent', label: 'Parent', desc: "I follow my child's progress" },
  { value: 'coach', label: 'Coach', desc: 'I coach a team or squad' },
];

/** Roles and date of birth for a new Google or Apple account. The date is always typed in, never taken from the provider. */
export function OnboardingForm({ redirectTo, volunteersEnabled }: { redirectTo: string; volunteersEnabled: boolean }) {
  const router = useRouter();
  const roleList = ALL_ROLES.filter((r) => r.value !== 'volunteer' || volunteersEnabled);
  const [roles, setRoles] = useState<Role[]>(['player']);
  const [dob, setDob] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const under18 = dob ? (ageOn(dob) ?? 99) < 18 : false;

  const toggle = (role: Role) => setRoles((cur) => (cur.includes(role) ? cur.filter((r) => r !== role) : [...cur, role]));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (roles.length === 0) { toast.error('Choose at least one role.'); return; }
    if (!isPlausibleDob(dob)) { toast.error('Enter your date of birth as a real date.'); return; }
    if (under18 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail.trim())) {
      toast.error('Under 18s need a parent or guardian email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/account/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roles, dateOfBirth: dob, ...(under18 ? { guardianEmail: guardianEmail.trim() } : {}) }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; guardianEmailSent?: boolean };
      if (!res.ok) { toast.error(body.error ?? 'Could not save your details. Try again.'); return; }
      if (under18 && body.guardianEmailSent === false) {
        toast.error('Your details are saved, but the confirmation email could not be sent. You can send it again from your dashboard.');
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      toast.error('Could not save your details. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm text-neutral-400">How will you use SHIFTUP? Select all that apply.</legend>
        {roleList.map((r) => {
          const selected = roles.includes(r.value);
          return (
            <button
              key={r.value}
              type="button"
              aria-pressed={selected}
              onClick={() => toggle(r.value)}
              disabled={loading}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:opacity-60 ${
                selected ? 'border-brand-gold bg-brand-gold/10' : 'border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <span className="flex-1">
                <span className="block text-sm font-semibold text-white">{r.label}</span>
                <span className="block text-xs text-neutral-500">{r.desc}</span>
              </span>
              <span className={`h-4 w-4 rounded-full border ${selected ? 'border-brand-gold bg-brand-gold' : 'border-neutral-600'}`} aria-hidden="true" />
            </button>
          );
        })}
      </fieldset>

      <Input label="Date of birth" type="date" required autoComplete="bday" value={dob}
        max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} />
      <p className="-mt-3 text-xs text-neutral-500">We ask for this ourselves and do not take it from Google or Apple. It decides which safeguards apply to your account.</p>

      {under18 ? (
        <div className="space-y-2">
          <Input label="Parent or guardian email" type="email" required value={guardianEmail}
            onChange={(e) => setGuardianEmail(e.target.value)} placeholder="parent@example.com" />
          <p className="text-xs text-neutral-500">We email them a link to confirm your account. It stays limited until they do.</p>
        </div>
      ) : null}

      <Button type="submit" loading={loading} className="w-full">Continue</Button>
    </form>
  );
}
