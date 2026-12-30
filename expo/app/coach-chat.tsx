// Ask my coach. A student and the coach they booked; a junior's parent can read it (read-only, from their own screen).

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { StateNotice } from '../components/StateNotice';
import { useAuth } from '../hooks/useAuth';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Msg = { id: string; sender_id: string; body: string; created_at: string };

export default function CoachChat() {
  const { with: other, name, child } = useLocalSearchParams<{ with: string; name?: string; child?: string }>();
  const { user } = useAuth();
  const readOnly = !!child;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const load = useCallback(async () => {
    try { setMessages((await api<{ messages: Msg[] }>(`/api/chat/coach?with=${other}${child ? `&child=${child}` : ''}`)).messages); setNote(''); }
    catch (e) { setNote(e instanceof Error ? e.message : 'Could not load the chat.'); }
  }, [other, child]);
  useEffect(() => { load(); }, [load]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    try { await api('/api/chat/coach', { method: 'POST', body: { to: other, body } }); setText(''); await load(); }
    catch (e) { setNote(e instanceof Error ? e.message : 'Could not send.'); }
  };

  return (
    <Screen title={name ? `Ask ${name}` : 'Ask my coach'} intro={readOnly ? 'You can read this chat. Only your child and their coach can write in it.' : 'A parent can read chats with under-18s.'} onRefresh={load}>
      {messages.length === 0 && !note && <StateNotice kind="empty" title="No messages yet" />}
      {messages.map((m) => {
        const mine = m.sender_id === user?.id;
        return (
          <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: mine ? '#C6FF1A' : '#FFFFFF', borderWidth: mine ? 0 : 1, borderColor: 'rgba(16,18,17,0.18)', borderRadius: radius.md, padding: 12 }}>
            <Text style={fonts.regular}>{m.body}</Text>
          </View>
        );
      })}
      {!!note && <Text style={[fonts.small, { color: colors.danger }]} accessibilityLiveRegion="polite" accessibilityRole="alert">{note}</Text>}
      {!readOnly && (
        <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
          <TextInput accessibilityLabel="Your message" value={text} onChangeText={setText} placeholder="Ask a question" placeholderTextColor={colors.textSubtle} multiline maxLength={1000}
            style={{ flex: 1, color: colors.text, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(16,18,17,0.18)', borderRadius: radius.md, padding: 12, minHeight: 44 }} />
          <Pressable onPress={send} accessibilityRole="button" accessibilityLabel="Send message" style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', backgroundColor: colors.gold, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, opacity: pressed ? 0.85 : 1 })}>
            <Text style={{ fontWeight: '800', color: '#0A1024' }}>Send</Text>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}
