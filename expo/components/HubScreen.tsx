// A footer tab whose sub-tabs (segments) switch the page shown inside it. The pages are the website's own,
// so web and app stay the same. The V6 top bar above them holds the role switcher, Profile and the coach menu (Payouts & Pricing and friends).

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebScreen from '../app/web';
import { useRoles } from '../hooks/useRoles';
import { useViewRole } from '../hooks/useViewRole';
import { tabsFor } from '../lib/hubs';
import { withViewRole } from '../lib/viewRolePath';
import type { StepsBridge } from '../lib/stepsBridge';
import { TopBar } from './v6/TopBar';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

/** `steps` hands the phone's step count to the website's Wellness Overview page, which draws it as its first card. */
export function HubScreen({ tab, camera, steps }: { tab: string; camera?: boolean; steps?: StepsBridge }) {
  const { active, isJunior } = useRoles();
  const { role } = useViewRole(active);
  const router = useRouter();
  const hub = tabsFor(role ?? 'player', { junior: isJunior }).find((t) => t.key === tab);
  const [open, setOpen] = useState(0);
  const [menuPath, setMenuPath] = useState<{ web: string; label: string } | null>(null);
  if (!hub) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <TopBar onOpenWeb={() => router.replace('/')} />
        <View style={styles.fallback}>
          <View style={styles.fallbackCard}>
            <Text style={styles.fallbackTitle}>This tab is not part of this view</Text>
            <Text style={[fonts.small, { marginTop: 4 }]}>Switch role at the top, or head back to Home.</Text>
            <Pressable onPress={() => router.replace('/')} accessibilityRole="button" style={styles.fallbackBtn}>
              <Text style={styles.fallbackBtnText}>Back to Home</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }
  const segs = hub.segments;
  const current = menuPath ?? (segs[Math.min(open, Math.max(segs.length - 1, 0))] ? { web: segs[Math.min(open, segs.length - 1)].web, label: segs[Math.min(open, segs.length - 1)].label } : { web: hub.web, label: hub.label });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopBar onOpenWeb={(web, label) => setMenuPath({ web, label })} />
      <View style={styles.row}>
        {segs.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={styles.pills}>
            <View style={styles.seg} accessibilityRole="tablist">
              {segs.map((s, i) => {
                const on = !menuPath && i === open;
                return (
                  <Pressable key={s.key} onPress={() => { setMenuPath(null); setOpen(i); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.pill, on && { borderBottomColor: '#10251E' }]}>
                    <Text style={[styles.pillText, on && { color: '#101211' }]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}
        {segs.length > 4 && <View pointerEvents="none" style={styles.fade} />}
      </View>
      <View style={{ flex: 1 }}>
        <WebScreen key={current.web} path={withViewRole(current.web, role ?? 'player')} title={current.label} camera={camera && current.web.startsWith('/analyse')} steps={steps} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  pills: { paddingVertical: 8, paddingRight: 24 },
  seg: { flexDirection: 'row', padding: 0, borderRadius: 0, backgroundColor: 'transparent', borderBottomWidth: 1, borderBottomColor: 'rgba(16,18,17,0.12)' },
  pill: { minHeight: 44, paddingHorizontal: 11, borderRadius: 0, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  pillText: { fontFamily: display.bold, color: '#3d4440', fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase' },
  fade: { alignSelf: 'stretch', width: 20, marginLeft: -20, backgroundColor: 'rgba(245,244,239,0.85)' },
  fallback: { flex: 1, padding: spacing.lg, justifyContent: 'center' },
  fallbackCard: { backgroundColor: '#FFFFFF', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', padding: spacing.lg },
  fallbackTitle: { fontFamily: display.heavy, color: colors.text as string, fontSize: 26, textTransform: 'uppercase' },
  fallbackBtn: { backgroundColor: '#C6FF1A', borderRadius: radius.md, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  fallbackBtnText: { color: '#0A1024', fontSize: 15, fontWeight: '800' },
  menuBtn: { width: 44, height: 44, marginVertical: 8, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(198,255,26,0.35)', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  menuText: { color: colors.text as string, fontWeight: '800' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-start', paddingTop: 90, paddingHorizontal: 12 },
  sheet: { backgroundColor: colors.surface2 as string, borderRadius: radius.lg, padding: 6, alignSelf: 'flex-start', minWidth: 240 },
  item: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  itemText: { color: colors.text as string, fontSize: 15, fontWeight: '700' },
});
