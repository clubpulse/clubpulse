// POST /api/club-enquiries -> { ok: true }
// "Register club interest" on the pricing page. Saved to club_enquiries and emailed to hello@shiftup.club.
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { fail, readJson } from '@/lib/utils/http';
import { sendEmail } from '@/lib/email/resend';
import { parseClubEnquiry } from '@/lib/payments/enquiry';
import { verifyTurnstile } from '@/lib/captcha/turnstile';
import { clientIp } from '@/lib/rate-limit/policies';

const NOTIFY_TO = process.env.CLUB_ENQUIRY_TO ?? 'hello@shiftup.club';

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const token = body && typeof body === 'object' ? (body as { captchaToken?: unknown }).captchaToken : null;
  if (!(await verifyTurnstile(typeof token === 'string' ? token : null, clientIp(req.headers)))) return fail('Please complete the check and try again.', 400);
  const parsed = parseClubEnquiry(body);
  if (!parsed.ok) return parsed.silent ? NextResponse.json({ ok: true }) : fail(parsed.error, 400);
  const v = parsed.value;
  const { error } = await createAdminClient().from('club_enquiries').insert(v);
  if (error) return fail('We could not save your details. Please email hello@shiftup.club instead.', 500);
  await sendEmail({
    to: NOTIFY_TO,
    replyTo: v.email,
    subject: `Club interest: ${v.club_name}`,
    text: [`Club: ${v.club_name}`, `Contact: ${v.contact_name} (${v.role})`, `Email: ${v.email}`, `Phone: ${v.phone}`, `Approximate club size: ${v.club_size}`, '', 'Also saved in club_enquiries.'].join('\n'),
  });
  return NextResponse.json({ ok: true });
}
