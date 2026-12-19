// A footer tab whose sub-tabs (segments) switch the page shown inside it. The pages are the website's own,
// so web and app stay the same. The V6 top bar above them holds the role switcher, Profile and the coach menu (Payouts & Pricing and friends).

import { useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebScreen from '../app/web';
import { useRoles } from '../hooks/useRoles';
import { useViewRole } from '../hooks/useViewRole';
import { tabsFor } from '../lib/hubs';
import { TopBar } from './v6/TopBar';
import { colors, radius } from '../constants/theme';

/**
 * `header` adds a native strip at the top of the open segment's page (Wellness shows today's steps on Overview).
 * It is part of the page, not pinned: it scrolls away 1:1 with the page and never covers it.
 */
export function HubScreen({ tab, camera, header }: { tab: string; camera?: boolean; header?: (segmentKey: string) => ReactNode }) {
  const { active, isJunior } = useRoles();
  const { role } = useViewRole(active);
  const hub = tabsFor(role ?? 'player', { junior: isJunior }).find((t) => t.key === tab);
  const [open, setOpen] = useState(0);
  const [menuPath, setMenuPath] = useState<{ web: string; label: string } | null>(null);
  if (!hub) return <SafeAreaView style={styles.safe} edges={['top']} />;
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
                  <Pressable key={s.key} onPress={() => { setMenuPath(null); setOpen(i); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.pill, on && { backgroundColor: colors.brandPrimary as string }]}>
                    <Text style={[styles.pillText, on && { color: '#0A1024' }]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>
      <PageWithHeader key={current.web} web={current.web} label={current.label} camera={camera && current.web.startsWith('/analyse')}
        strip={menuPath ? null : header?.(segs[Math.min(open, Math.max(segs.length - 1, 0))]?.key ?? '') ?? null} />
    </SafeAreaView>
  );
}

/** The website page, with an optional native strip laid over blank space at its top that moves up as the page scrolls. */
function PageWithHeader({ web, label, camera, strip }: { web: string; label: string; camera?: boolean; strip: ReactNode }) {
  const [height, setHeight] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const reserved = strip ? height : 0;
  return (
    <View style={{ flex: 1 }}>
      <WebScreen path={web} title={label} camera={camera} topInset={reserved} onScrollY={strip ? (y) => scrollY.setValue(y) : undefined} />
      {strip ? (
        <Animated.View
          pointerEvents="box-none"
          onLayout={(event) => setHeight(Math.ceil(event.nativeEvent.layout.height))}
          style={[styles.overlay, { transform: [{ translateY: Animated.multiply(scrollY, -1) }] }]}
        >
          {strip}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  safe: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  pills: { paddingVertical: 8 },
  seg: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: '#121A36' },
  pill: { minHeight: 40, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center' },
  pillText: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
  menuBtn: { width: 44, height: 44, marginVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(198,255,26,0.35)', backgroundColor: '#121A36', alignItems: 'center', justifyContent: 'center' },
  menuText: { color: colors.white as string, fontWeight: '800' },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-start', paddingTop: 90, paddingHorizontal: 12 },
  sheet: { backgroundColor: colors.surface2 as string, borderRadius: radius.lg, padding: 6, alignSelf: 'flex-start', minWidth: 240 },
  item: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  itemText: { color: colors.white as string, fontSize: 15, fontWeight: '700' },
});
