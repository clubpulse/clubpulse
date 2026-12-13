// A footer tab whose sub-tabs (segments) switch the page shown inside it. The pages are the website's own,
// so web and app stay the same. Coaches also get the Coach menu here (Payouts & Pricing and friends).

import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import WebScreen from '../app/web';
import { useRoles } from '../hooks/useRoles';
import { useViewRole } from '../hooks/useViewRole';
import { COACH_MENU, tabsFor } from '../lib/hubs';
import { colors, radius } from '../constants/theme';

export function HubScreen({ tab, camera }: { tab: string; camera?: boolean }) {
  const { active, isJunior } = useRoles();
  const { role } = useViewRole(active);
  const hub = tabsFor(role ?? 'player', { junior: isJunior }).find((t) => t.key === tab);
  const [open, setOpen] = useState(0);
  const [menu, setMenu] = useState(false);
  const [menuPath, setMenuPath] = useState<{ web: string; label: string } | null>(null);
  if (!hub) return <SafeAreaView style={styles.safe} edges={['top']} />;
  const segs = hub.segments;
  const current = menuPath ?? (segs[Math.min(open, Math.max(segs.length - 1, 0))] ? { web: segs[Math.min(open, segs.length - 1)].web, label: segs[Math.min(open, segs.length - 1)].label } : { web: hub.web, label: hub.label });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.row}>
        {role === 'coach' && (
          <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Coach menu" style={styles.menuBtn}>
            <Ionicons name="menu" size={20} color={colors.white as string} />
            <Text style={styles.menuText}>Coach</Text>
          </Pressable>
        )}
        {segs.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
            {segs.map((s, i) => {
              const on = !menuPath && i === open;
              return (
                <Pressable key={s.key} onPress={() => { setMenuPath(null); setOpen(i); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.pill, on && { backgroundColor: hub.color, borderColor: hub.color }]}>
                  <Text style={[styles.pillText, on && { color: '#0A1024' }]}>{s.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <WebScreen key={current.web} path={current.web} title={current.label} camera={camera} />
      </View>
      <Modal visible={menu} transparent animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={styles.scrim} onPress={() => setMenu(false)}>
          <View style={styles.sheet}>
            {COACH_MENU.map((m) => (
              <Pressable key={m.key} accessibilityRole="button" style={styles.item} onPress={() => { setMenu(false); setMenuPath({ web: m.web, label: m.label }); }}>
                <Text style={styles.itemText}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  pills: { gap: 8, paddingVertical: 8 },
  pill: { minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border as string, justifyContent: 'center' },
  pillText: { color: colors.white as string, fontSize: 13, fontWeight: '700' },
  menuBtn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 8 },
  menuText: { color: colors.white as string, fontWeight: '800' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-start', paddingTop: 90, paddingHorizontal: 12 },
  sheet: { backgroundColor: colors.surface2 as string, borderRadius: radius.lg, padding: 6, alignSelf: 'flex-start', minWidth: 240 },
  item: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  itemText: { color: colors.white as string, fontSize: 15, fontWeight: '700' },
});
