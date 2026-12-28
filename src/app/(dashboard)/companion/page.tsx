import { requireUser } from '@/lib/auth/server';
import { restrictedFeatureScreen } from '@/components/safeguarding/RestrictedFeature';
import { createClient } from '@/lib/supabase/server';
import { ChatWindow, type DisplayMessage } from '@/components/companion/ChatWindow';
import { getPaidAccess } from '@/lib/billing/access';

export default async function CompanionPage() {
  const user = await requireUser();
  { const restricted = await restrictedFeatureScreen(user.id, 'Coach AI'); if (restricted) return restricted; }
  const supabase = await createClient();

  // Resume the latest conversation (RLS limits this to the user's own rows)
  const { data } = await supabase
    .from('ai_conversations')
    .select('id, messages')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const messages: DisplayMessage[] = Array.isArray(data?.messages)
    ? (data.messages as { role: 'user' | 'assistant'; content: string }[]).map((m) => ({ role: m.role, content: m.content }))
    : [];

  // The same check the route makes. If it cannot be read the chat stays open and the route decides.
  const access = await getPaidAccess(user.id, user.email).catch(() => null);
  return <ChatWindow initialMessages={messages} initialConversationId={data?.id ?? null} access={access && !access.allowed ? 'plan' : 'open'} />;
}
