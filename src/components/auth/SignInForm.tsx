'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCaptcha } from '@/components/auth/Captcha';
import { SocialButtons } from '@/components/auth/SocialButtons';

export function SignInForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const captcha = useCaptcha();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (captcha.required && !captcha.token) { toast.error('Please complete the check first'); return; }
    setLoading(true);
    const { error } = await createClient().auth.signInWithPassword({
      email, password, options: captcha.token ? { captchaToken: captcha.token } : undefined,
    });
    setLoading(false);
    captcha.reset();

    if (error) {
      toast.error(error.message);
      return;
    }
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Email" type="email" required autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <Input label="Password" type="password" required autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        <div className="text-right">
          <Link href="/auth/reset-password" className="text-xs text-neutral-400 hover:text-white">
            Forgot password?
          </Link>
        </div>
        {captcha.widget}
        <Button type="submit" loading={loading} className="w-full">Sign in</Button>
      </form>

      <SocialButtons mode="sign-in" redirectTo={redirectTo} />
    </>
  );
}
