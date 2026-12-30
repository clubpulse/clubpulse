// The building blocks of the SHIFTUP V6 app dashboard design ("SHIFTUP App Dashboard"): Header, Title, Section, Lime card,
// Prompt bar, Tiles, Stats, Card, List, Seg, Chips, Calendar, Note, Cream card. Every app screen is composed from these so the
// phone matches the design. Sizes, radii and colours come straight from the design file. Presentation only.

import { useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, display, statNum } from '../../constants/theme';
import { TopBar } from './TopBar';
import { C } from './colors';

export { C };
type Icon = keyof typeof Ionicons.glyphMap;

/** The page frame: safe area, scrolling, pull to refresh, and the 16px rhythm the design uses between blocks. */
export function Page({ onRefresh, children, bar, top }: { onRefresh?: () => Promise<void>; children: ReactNode; bar?: boolean; top?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <SafeAreaView style={s.safe} edges={top ? ['top', 'bottom'] : ['bottom']}>
      {bar && <TopBar />}
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={busy} tintColor={C.lime} onRefresh={async () => { setBusy(true); await onRefresh(); setBusy(false); }} /> : undefined}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Header({ sub, title }: { sub: string; title: string }) {
  return (
    <View>
      <Text style={s.headerSub}>{sub}</Text>
      <Text style={s.headerTitle} accessibilityRole="header">{title}</Text>
    </View>
  );
}

export function Title({ title, tag, tagBg = C.cream }: { title: string; tag?: string; tagBg?: string; tagFg?: string }) {
  return (
    <View style={s.titleRow}>
      <Text style={s.titleText} accessibilityRole="header">{title}</Text>
      {!!tag && <Text style={[s.tagText, { color: tagBg === C.cream ? '#10251E' : tagBg }]}>{tag}</Text>}
    </View>
  );
}

export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionText} accessibilityRole="header">{title}</Text>
      {!!action && <Pressable onPress={onAction} accessibilityRole="button" hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}><Text style={s.sectionAction}>{action}</Text></Pressable>}
    </View>
  );
}

export function LimeCard({ label, title, body, cta, onPress }: { label: string; title: string; body?: string; cta?: string; onPress?: () => void }) {
  return (
    <View style={s.lime}>
      <Text style={s.limeLabel}>{label}</Text>
      <Text style={s.limeTitle}>{title}</Text>
      {!!body && <Text style={s.limeBody}>{body}</Text>}
      {!!cta && <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.limeCta, pressed && { opacity: 0.8 }]}><Text style={s.limeCtaText}>{cta}</Text></Pressable>}
    </View>
  );
}

export function Prompt({ text, onPress }: { text: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={text} style={({ pressed }) => [s.prompt, pressed && { opacity: 0.8 }]}>
      <Ionicons name="chatbubble-ellipses-outline" size={18} color="#10251E" />
      <Text style={s.promptText}>{text}</Text>
      <View style={s.promptGo}><Ionicons name="arrow-up" size={16} color={C.ink} /></View>
    </Pressable>
  );
}

export type TileItem = { label: string; title: string; sub?: string; color: string; icon: Icon; onPress?: () => void };
export function Tiles({ items }: { items: TileItem[] }) {
  return (
    <View style={s.tiles}>
      {items.map((t) => (
        <Pressable key={t.label} onPress={t.onPress} disabled={!t.onPress} accessibilityRole={t.onPress ? 'button' : undefined} style={({ pressed }) => [s.tile, { borderLeftColor: t.color }, pressed && { opacity: 0.8 }]}>
          <View style={s.tileHead}><Ionicons name={t.icon} size={16} color={t.color === C.lime ? '#10251E' : t.color} /><Text style={[s.tileLabel, { color: t.color === C.lime ? '#10251E' : t.color }]}>{t.label}</Text></View>
          <Text style={s.tileTitle}>{t.title}</Text>
          {!!t.sub && <Text style={s.tileSub}>{t.sub}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

export function Stats({ items }: { items: Array<{ l: string; v: string | number; c?: string }> }) {
  return (
    <View style={s.stats}>
      {items.map((it) => (
        <View key={it.l} style={s.stat}>
          <Text style={s.statL}>{it.l}</Text>
          <Text style={[s.statV, { color: it.c ?? '#101211' }]}>{it.v}</Text>
        </View>
      ))}
    </View>
  );
}

export function InfoCard({ label, text, color, sub, bg = C.card }: { label: string; text: string; color: string; sub?: string; bg?: string; border?: string }) {
  return (
    <View style={[s.card, { backgroundColor: bg, borderLeftColor: color }]}>
      <Text style={[s.cardLabel, { color: color === C.lime ? '#10251E' : color }]}>{label}</Text>
      <Text style={s.cardText}>{text}</Text>
      {!!sub && <Text style={s.cardSub}>{sub}</Text>}
    </View>
  );
}

export type Row = { key?: string; title: string; sub?: string; color: string; icon: Icon; tag?: string; tagColor?: string; onPress?: () => void; children?: ReactNode };
export function List({ items }: { items: Row[] }) {
  return (
    <View>
      {items.map((r, i) => (
        <View key={r.key ?? `${r.title}${i}`} style={s.row}>
          <Pressable onPress={r.onPress} disabled={!r.onPress} accessibilityRole={r.onPress ? 'button' : undefined} accessibilityLabel={r.title} style={s.rowMain}>
            <View style={s.rowIcon}><Ionicons name={r.icon} size={20} color={r.color} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.rowTitle} numberOfLines={2}>{r.title}</Text>
              {!!r.sub && <Text style={s.rowSub} numberOfLines={2}>{r.sub}</Text>}
            </View>
            {!!r.tag && <Text style={[s.rowTag, { color: r.tagColor ?? r.color }]}>{r.tag}</Text>}
            {!!r.onPress && <Ionicons name="chevron-forward" size={16} color={C.w} />}
          </Pressable>
          {r.children}
        </View>
      ))}
    </View>
  );
}

export function Seg<K extends string>({ items, value, onChange }: { items: Array<[K, string]>; value: K; onChange: (k: K) => void }) {
  return (
    <View style={s.seg} accessibilityRole="tablist">
      {items.map(([k, label]) => (
        <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: value === k }} style={({ pressed }) => [s.segItem, value === k && { backgroundColor: C.lime }, pressed && value !== k && { opacity: 0.7 }]}>
          <Text style={[s.segText, { color: value === k ? C.ink : '#3d4440' }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Chips<K extends string>({ items, value, onChange }: { items: Array<[K, string]>; value: K; onChange: (k: K) => void }) {
  return (
    <View style={s.chips}>
      {items.map(([k, label]) => {
        const on = value === k;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="button" accessibilityState={{ selected: on }} style={({ pressed }) => [s.chip, on && { backgroundColor: C.lime, borderColor: C.lime }, pressed && !on && { opacity: 0.7 }]}>
            <Text style={[s.chipText, { color: on ? C.ink : '#3d4440' }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export type CalRow = { day: string; date: string; title: string; sub: string; status: string; color: string; onPress?: () => void };
export function Calendar({ items }: { items: CalRow[] }) {
  return (
    <View>
      {items.map((c, i) => (
        <View key={`${c.day}${c.date}${i}`} style={s.cal}>
          <View style={{ width: 48, alignItems: 'center' }}>
            <Text style={[s.calDay, { color: c.color }]}>{c.day}</Text>
            <Text style={[s.calDate, statNum]}>{c.date}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.rowTitle}>{c.title}</Text>
            <Text style={s.rowSub}>{c.sub}</Text>
          </View>
          <Text style={[s.calBtnText, { color: c.color }]}>{c.status}</Text>
        </View>
      ))}
    </View>
  );
}

export function Note({ text }: { text: string }) { return <Text style={s.note}>{text}</Text>; }

export function CreamCard({ label, title, body, cta, onPress }: { label: string; title: string; body: string; cta?: string; onPress?: () => void }) {
  return (
    <View style={s.cream}>
      <Text style={s.creamLabel}>{label}</Text>
      <Text style={s.creamTitle}>{title}</Text>
      <Text style={s.creamBody}>{body}</Text>
      {!!cta && <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.creamCta, pressed && { opacity: 0.8 }]}><Text style={s.creamCtaText}>{cta}</Text></Pressable>}
    </View>
  );
}

export function Button({ text, primary, onPress, disabled }: { text: string; primary?: boolean; onPress?: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={({ pressed }) => [s.btn, primary ? { backgroundColor: C.lime, borderColor: C.lime } : { borderColor: 'rgba(16,18,17,0.28)' }, disabled && { opacity: 0.45 }, pressed && !disabled && { opacity: 0.8 }]}>
      <Text style={[s.btnText, { color: primary ? C.ink : '#101211' }]}>{text}</Text>
    </Pressable>
  );
}

const HAIR = 'rgba(16,18,17,0.12)';
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: { padding: 16, gap: 18, paddingBottom: 40 },
  headerSub: { fontSize: 13, color: '#3d4440' },
  headerTitle: { fontFamily: display.heavy, fontSize: 30, lineHeight: 32, letterSpacing: -0.3, color: '#101211' },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 10 },
  titleText: { fontFamily: display.heavy, fontSize: 38, lineHeight: 40, letterSpacing: -0.3, textTransform: 'uppercase', color: '#101211' },
  tagText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.7 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: HAIR },
  sectionText: { fontFamily: display.heavy, fontSize: 22, lineHeight: 24, letterSpacing: 0.2, textTransform: 'uppercase', color: '#101211' },
  sectionAction: { fontSize: 13, fontWeight: '600', color: '#10251E' },
  lime: { padding: 16, borderRadius: 4, backgroundColor: colors.surface1 as string, borderLeftWidth: 3, borderLeftColor: '#10251E', gap: 8 },
  limeLabel: { fontFamily: display.bold, fontSize: 15, letterSpacing: 0.6, textTransform: 'uppercase', color: '#10251E' },
  limeTitle: { fontFamily: display.heavy, fontSize: 30, lineHeight: 32, color: '#101211' },
  limeBody: { fontSize: 14, lineHeight: 20, color: '#3d4440' },
  limeCta: { alignSelf: 'flex-start', marginTop: 4, minHeight: 44, paddingHorizontal: 20, borderRadius: 4, backgroundColor: C.lime, justifyContent: 'center' },
  limeCtaText: { color: C.ink, fontWeight: '800', fontSize: 14 },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: 16, paddingRight: 8, borderRadius: 4, backgroundColor: C.card, borderLeftWidth: 3, borderLeftColor: '#10251E' },
  promptText: { flex: 1, fontSize: 14, color: '#3d4440' },
  promptGo: { width: 36, height: 36, borderRadius: 4, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, gap: 6, padding: 14, borderRadius: 4, backgroundColor: C.card, borderLeftWidth: 3 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tileLabel: { fontFamily: display.bold, fontSize: 14, letterSpacing: 0.6, flexShrink: 1 },
  tileTitle: { fontSize: 15, fontWeight: '600', lineHeight: 20, color: '#101211' },
  tileSub: { fontSize: 12, lineHeight: 17, color: C.w },
  stats: { flexDirection: 'row', gap: 0, borderTopWidth: 1, borderTopColor: HAIR, borderBottomWidth: 1, borderBottomColor: HAIR },
  stat: { flex: 1, paddingVertical: 12, paddingHorizontal: 4 },
  statL: { fontSize: 12, fontWeight: '600', color: C.w },
  statV: { fontFamily: display.heavy, fontSize: 30, lineHeight: 32, marginTop: 2, fontVariant: ['tabular-nums'], letterSpacing: -0.4 },
  card: { padding: 16, borderRadius: 4, borderLeftWidth: 3 },
  cardLabel: { fontFamily: display.bold, fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase' },
  cardText: { fontSize: 15, fontWeight: '600', lineHeight: 21, color: '#101211', marginTop: 6 },
  cardSub: { fontSize: 13, lineHeight: 19, color: '#3d4440', marginTop: 4 },
  row: { borderBottomWidth: 1, borderBottomColor: HAIR },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 },
  rowIcon: { width: 28, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#101211' },
  rowSub: { fontSize: 13, lineHeight: 18, color: C.w, marginTop: 2 },
  rowTag: { fontSize: 13, fontWeight: '700' },
  seg: { flexDirection: 'row', padding: 4, borderRadius: 4, backgroundColor: colors.surface2 as string },
  segItem: { flex: 1, minHeight: 44, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: display.bold, fontSize: 14, letterSpacing: 0.8, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(16,18,17,0.22)', justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600' },
  cal: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: HAIR },
  calDay: { fontFamily: display.bold, fontSize: 14, letterSpacing: 0.7, textTransform: 'uppercase' },
  calDate: { fontSize: 28, lineHeight: 30, color: '#101211' },
  calBtnText: { fontSize: 13, fontWeight: '700' },
  note: { fontSize: 12, lineHeight: 18, color: C.w },
  cream: { padding: 16, borderRadius: 4, backgroundColor: C.cream, gap: 6 },
  creamLabel: { fontFamily: display.bold, fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.cherry },
  creamTitle: { fontFamily: display.heavy, fontSize: 26, lineHeight: 28, color: C.ink },
  creamBody: { fontSize: 14, lineHeight: 20, color: C.ink },
  creamCta: { alignSelf: 'flex-start', marginTop: 6, minHeight: 44, paddingHorizontal: 18, borderRadius: 4, backgroundColor: C.cherry, justifyContent: 'center' },
  creamCtaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  btn: { minHeight: 48, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnText: { fontWeight: '800', fontSize: 15 },
});
