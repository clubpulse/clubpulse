// Notifications: someone wants to connect, someone accepted. Opening a request goes to Partnerships.

import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { CommunityError } from '../../components/CommunityBits';
import { BLUE, ago, type ConnectionRow, type Notice } from '../../lib/community';
import { colors, fonts, radius, spacing } from '../../constants/theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<Notice[] | null>(null);
  const [threads, setThreads] = useState<ConnectionRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [notes, links] = await Promise.all([
        api<{ items: Notice[] }>('/api/community/notifications'),
        api<{ connections: ConnectionRow[] }>('/api/community/connections'),
      ]);
      setItems(notes.items);
      setThreads(links.connections.filter((c) => c.state === 'connected'));
      setError(null);
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load notifications.'); setItems([]); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const open = async (n: Notice) => {
    if (!n.read) { try { await api('/api/community/notifications', { method: 'POST', body: { id: n.id } }); } catch { /* best effort */ } }
    // A parent is taken to the answer they need to give; everyone else to Partnerships
    router.push(n.kind === 'parent_approval_needed' ? '/community/approvals' : n.kind === 'applause' ? '/community/feed' : '/community/partnerships');
  };
  const readAll = async () => { try { await api('/api/community/notifications', { method: 'POST', body: {} }); } catch { /* best effort */ } load(); };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} tintColor={BLUE} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        {error && <CommunityError message={error} onSaved={load} />}
        {!items && <ActivityIndicator size="large" color={BLUE} />}
        <Text style={styles.title}>Messages</Text>
        {threads.length === 0 && <Text style={fonts.small}>Messages open once you have a Partnership.</Text>}
        {threads.map((t) => (
          <Pressable key={t.id} onPress={() => router.push({ pathname: '/community/chat/[id]', params: { id: t.id } })} accessibilityRole="button" accessibilityLabel={`${t.person.name}. Open messages`} style={styles.card}>
            <Text style={styles.title}>{t.person.name}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => router.push('/community/partnerships')} accessibilityRole="button"><Text style={styles.link}>Open Partnerships</Text></Pressable>
        <Text style={styles.title}>Notifications</Text>
        {items && items.some((n) => !n.read) && <Pressable onPress={readAll} accessibilityRole="button"><Text style={styles.link}>Mark all as read</Text></Pressable>}
        {items && items.length === 0 && !error && <Text style={[fonts.small, { textAlign: 'center', marginTop: spacing.xl }]}>Nothing yet. Requests to connect appear here.</Text>}
        {items?.map((n) => (
          <Pressable key={n.id} onPress={() => open(n)} accessibilityRole="button" style={[styles.card, n.read && { opacity: 0.65 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{n.title}</Text>
              {!!n.body && <Text style={fonts.small}>{n.body}</Text>}
              <Text style={fonts.small}>{ago(n.createdAt)}</Text>
            </View>
            {!n.read && <View style={styles.dot} />}
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.navyLight, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  title: { fontSize: 16, fontWeight: '700', color: colors.white },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: BLUE },
  link: { fontSize: 14, fontWeight: '600', color: BLUE },
});
