// GET /api/coach/payout-account -> masked details only      PUT { holder, sortCode, accountNumber }
// Bank details are encrypted before they are stored and are never sent back in full. Every create or edit
// is written to coach_payout_audit and a confirmation email goes to the coach.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { encrypt, encryptionConfigured, maskAccount, maskSortCode, parseBank } from '@/lib/payments/crypto';
import { sendEmail } from '@/lib/email/resend';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { data } = await createAdminClient().from('coach_payout_accounts').select('account_holder, sort_code_masked, account_last4, updated_at').eq('coach_user_id', user.id).maybeSingle();
  return NextResponse.json({ account: data ? { holder: data.account_holder, sortCode: data.sort_code_masked, accountNumber: `****${data.account_last4}`, updatedAt: data.updated_at } : null });
}

export async function PUT(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const admin = createAdminClient();
  const { data: coach } = await admin.from('coach_profiles').select('id').eq('user_id', user.id).limit(1);
  if (!coach?.length) return fail('Only coaches can add payout details.', 403);
  if (!encryptionConfigured()) return fail('Payout details are not switched on yet.', 503);
  const bank = parseBank(await readJson(req));
  if (!bank.ok) return fail(bank.error, 400);
  const { data: existing } = await admin.from('coach_payout_accounts').select('coach_user_id').eq('coach_user_id', user.id).maybeSingle();
  const { error } = await admin.from('coach_payout_accounts').upsert({
    coach_user_id: user.id,
    account_holder: bank.holder,
    sort_code_enc: encrypt(bank.sortCode),
    account_number_enc: encrypt(bank.accountNumber),
    sort_code_masked: maskSortCode(bank.sortCode),
    account_last4: bank.accountNumber.slice(-4),
    updated_at: new Date().toISOString(),
  }, { onConflict: 'coach_user_id' });
  if (error) return fail('Could not save your bank details.', 500);
  await admin.from('coach_payout_audit').insert({ coach_user_id: user.id, action: existing ? 'updated' : 'created' });
  if (user.email) await sendEmail({ to: user.email, subject: 'Your SHIFTUP payout details were changed', text: `Your payout bank account (${maskAccount(bank.accountNumber)}) was ${existing ? 'updated' : 'added'}.\n\nIf this was not you, email hello@shiftup.club straight away.` });
  return NextResponse.json({ account: { holder: bank.holder, sortCode: maskSortCode(bank.sortCode), accountNumber: maskAccount(bank.accountNumber) } });
}
