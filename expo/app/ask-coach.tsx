// Ask my coach: the coaches you have booked. Opens the chat with one of them.

import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { StateNotice } from '../components/StateNotice';
import { fonts } from '../constants/theme';

export default function AskCoach() {
  const router = useRouter();
  const [coaches, setCoaches] = useState<Array<{ id: string; name: string }> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<{ coaches: Array<{ id: string; name: string }> }>('/api/chat/coach?list=mine').then((r) => setCoaches(r.coaches)).catch((e) => { setCoaches([]); setError(e instanceof Error ? e.message : 'Could not load.'); }); }, []);
  return (
    <Screen title="Ask my coach" intro="Chat with a coach you have booked. If you are under 18, your parent can read the chat.">
      {coaches === null && <StateNotice kind="loading" title="Loading your coaches" />}
      {coaches?.length === 0 && !error && <StateNotice kind="empty" title="No coaches yet" body="Book a session with a coach to start a chat." />}
      {!!error && <StateNotice kind="error" title="Your coaches could not be loaded" body={error} />}
      {coaches?.map((c) => (
        <Pressable key={c.id} onPress={() => router.push({ pathname: '/coach-chat', params: { with: c.id, name: c.name } } as never)} accessibilityRole="button" accessibilityLabel={`Chat with ${c.name}`} style={{ minHeight: 44 }}>
          <GlowCard tint="#38BDF8"><Text style={fonts.title}>{c.name}  ›</Text></GlowCard>
        </Pressable>
      ))}
    </Screen>
  );
}
