'use client';

import { Glyph } from '@/components/icons/Glyph';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { completeSignup } from '@/app/auth/signup/actions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCaptcha } from '@/components/auth/Captcha';
import { VOLUNTEERS_ENABLED } from '@/lib/nav/menu';
import { ageOn, isPlausibleDob } from '@/lib/community/age';
import { parsePlanSlug } from '@/lib/payments/plans';

type Role = 'player' | 'volunteer' | 'parent' | 'coach';

const ALL_ROLES: { value: Role; label: string; icon: string; desc: string }[] = [
  { value: 'player',    label: 'Player',    icon: 'cricket-bat-and-ball', desc: 'I play cricket and want to earn Scores' },
  { value: 'volunteer', label: 'Volunteer', icon: 'person-raising-both-hands-in-celebration', desc: 'I help run and support the game' },
  { value: 'parent',    label: 'Parent',    icon: 'man-girl', desc: "I follow my child's progress" },
  { value: 'coach',     label: 'Coach',     icon: 'direct-hit', desc: 'I coach a team or squad' },
];

// Volunteering is parked for now (set NEXT_PUBLIC_VOLUNTEERS_ENABLED=true to bring it back)
const ROLES = ALL_ROLES.filter((r) => r.value !== 'volunteer' || VOLUNTEERS_ENABLED);

export function SignUpForm({ plan, next }: { plan?: string; next?: string }) {
  const router = useRouter();
  // A paid plan chosen on the website: after sign-up the person goes straight to Square checkout.
  const chosen = parsePlanSlug(plan);
  const afterSignUp = chosen ? `/checkout/start?plan=${encodeURIComponent(plan as string)}` : next ?? '/dashboard';
  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [roles, setRoles] = useState<Role[]>(chosen ? [chosen.role] : []);
  // Under 18: a parent or guardian is mandatory, and the account stays locked until they say yes
  const under18 = dob ? (ageOn(dob) ?? 99) < 18 : false;
  const [loading, setLoading] = useState(false);
  const captcha = useCaptcha();

  function toggleRole(role: Role) {
    setRoles((current) => (current.includes(role) ? current.filter((r) => r !== role) : [...current, role]));
  }

  function handleDetails(event: FormEvent) {
    event.preventDefault();
    if (!isPlausibleDob(dob)) { toast.error('Enter your date of birth as a real date.'); return; }
    if (!/^[+()\d][\d\s()+-]{6,}$/.test(phone.trim())) { toast.error('Enter a phone number we can reach you on.'); return; }
    if (under18 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail.trim())) {
      toast.error('Under 18s need a parent or guardian email address.');
      return;
    }
    setStep(2);
  }

  async function handleCreate() {
    if (roles.length === 0) return;
    if (captcha.required && !captcha.token) { toast.error('Please complete the check first'); return; }
    setLoading(true);

    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: {
        captchaToken: captcha.token ?? undefined,
        // Kept in metadata so the profile can still be created after email confirmation
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          roles,
          date_of_birth: dob,
          ...(under18 ? { guardian_email: guardianEmail.trim().toLowerCase() } : {}),
        },
        emailRedirectTo: `${window.location.origin}/auth/callback${afterSignUp !== '/dashboard' ? `?next=${encodeURIComponent(afterSignUp)}` : ''}`,
      },
    });

    captcha.reset();
    if (error || !data.user) {
      setLoading(false);
      toast.error(error?.message ?? 'Sign up failed');
      return;
    }

    // No session yet means email confirmation is on: the callback creates the profile later
    if (!data.session) {
      router.push(`/auth/email-sent?email=${encodeURIComponent(email)}`);
      return;
    }

    const result = await completeSignup({
      userId: data.user.id,
      fullName: fullName.trim(),
      email,
      roles,
      dateOfBirth: dob,
      ...(under18 ? { guardianEmail: guardianEmail.trim() } : {}),
    });
    setLoading(false);
    if (!result.success) {
      toast.error(result.error);
      // The account already exists. The dashboard prompt can send the guardian email again.
      if (under18 && /confirmation email|guardian confirmation/i.test(result.error)) {
        router.push('/dashboard');
        router.refresh();
      }
      return;
    }
    router.push(afterSignUp);
    router.refresh();
  }

  if (step === 1) {
    return (
      <form onSubmit={handleDetails} className="space-y-4">
        <Input label="Full name" required autoComplete="name" value={fullName}
          onChange={(e) => setFullName(e.target.value)} placeholder="Sam Taylor" />
        <Input label="Email" type="email" required autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <Input label="Phone" type="tel" required autoComplete="tel" value={phone}
          onChange={(e) => setPhone(e.target.value)} placeholder="07123 456789" />
        <Input label="Date of birth" type="date" required autoComplete="bday" value={dob} max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDob(e.target.value)} />
        {under18 ? (
          <Input label="Parent or guardian email" type="email" required autoComplete="email" value={guardianEmail}
            onChange={(e) => setGuardianEmail(e.target.value)} placeholder="parent@example.com" />
        ) : null}
        <Input label="Password" type="password" required minLength={8} autoComplete="new-password" value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
        <Button type="submit" className="w-full">Continue</Button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-400">How will you use SHIFTUP? Select all that apply.</p>
      <div className="space-y-2">
        {ROLES.map((r) => {
          const selected = roles.includes(r.value);
          return (
            <button
              key={r.value}
              type="button"
              onClick={() => toggleRole(r.value)}
              disabled={loading}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:opacity-60 ${
                selected ? 'border-brand-gold bg-brand-gold/10' : 'border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <span className="text-2xl"><Glyph e={r.icon} /></span>
              <span className="flex-1">
                <span className="block text-sm font-semibold text-white">{r.label}</span>
                <span className="block text-xs text-neutral-500">{r.desc}</span>
              </span>
              {selected && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-gold text-xs font-bold text-neutral-950"><Glyph e="✓" /></span>
              )}
            </button>
          );
        })}
      </div>
      {captcha.widget}
      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => setStep(1)} disabled={loading} className="flex-1">Back</Button>
        <Button onClick={handleCreate} loading={loading} disabled={roles.length === 0} className="flex-1">
          Create account
        </Button>
      </div>
      <p className="text-center text-xs text-neutral-500">
        By creating an account you agree to our{' '}
        <a href="/terms" target="_blank" rel="noreferrer" className="underline hover:text-neutral-300">terms of use</a> and{' '}
        <a href="/privacy" target="_blank" rel="noreferrer" className="underline hover:text-neutral-300">privacy policy</a>.
      </p>
    </div>
  );
}
