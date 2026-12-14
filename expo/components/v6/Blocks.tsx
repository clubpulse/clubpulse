// The building blocks of the SHIFTUP V6 app dashboard design ("SHIFTUP App Dashboard"): Header, Title, Section, Lime card,
// Prompt bar, Tiles, Stats, Card, List, Seg, Chips, Calendar, Note, Cream card. Every app screen is composed from these so the
// phone matches the design. Sizes, radii and colours come straight from the design file. Presentation only.

import { useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, display } from '../../constants/theme';

export const C = { lime: '#C6FF1A', amber: '#FBBF24', teal: '#2DD4BF', pink: '#F472B6', blue: '#60A5FA', cream: '#F0E2BE', pinkB: '#F8509A', cherry: '#D0112B', ink: '#0A1024', card: '#121A36', w: 'rgba(255,255,255,0.72)', line: 'rgba(255,255,255,0.12)' };
type Icon = keyof typeof Ionicons.glyphMap;

/** The page frame: safe area, scrolling, pull to refresh, and the 16px rhythm the design uses between blocks. */
export function Page({ onRefresh, children }: { onRefresh?: () => Promise<void>; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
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

export function Title({ title, tag, tagBg = C.cream, tagFg = C.ink }: { title: string; tag?: string; tagBg?: string; tagFg?: string }) {
  return (
    <View style={s.titleRow}>
      <Text style={s.titleText} accessibilityRole="header">{title}</Text>
      {!!tag && <View style={[s.tag, { backgroundColor: tagBg }]}><Text style={[s.tagText, { color: tagFg }]}>{tag}</Text></View>}
    </View>
  );
}

export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionText} accessibilityRole="header">{title}</Text>
      {!!action && <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10}><Text style={s.sectionAction}>{action}</Text></Pressable>}
    </View>
  );
}

export function LimeCard({ label, title, body, cta, onPress }: { label: string; title: string; body?: string; cta?: string; onPress?: () => void }) {
  return (
    <View style={s.lime}>
      <Text style={s.limeLabel}>{label}</Text>
      <Text style={s.limeTitle}>{title}</Text>
      {!!body && <Text style={s.limeBody}>{body}</Text>}
      {!!cta && <Pressable onPress={onPress} accessibilityRole="button" style={s.limeCta}><Text style={s.limeCtaText}>{cta}</Text></Pressable>}
    </View>
  );
}

export function Prompt({ text, onPress }: { text: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={text} style={s.prompt}>
      <Ionicons name="chatbubble-ellipses-outline" size={18} color={C.lime} />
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
        <Pressable key={t.label} onPress={t.onPress} disabled={!t.onPress} accessibilityRole={t.onPress ? 'button' : undefined} style={({ pressed }) => [s.tile, { borderColor: `${t.color}59` }, pressed && { opacity: 0.8 }]}>
          <View style={s.tileHead}><Ionicons name={t.icon} size={16} color={t.color} /><Text style={[s.tileLabel, { color: t.color }]} numberOfLines={1}>{t.label}</Text></View>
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
          <Text style={[s.statV, { color: it.c ?? '#FFFFFF' }]}>{it.v}</Text>
        </View>
      ))}
    </View>
  );
}

export function InfoCard({ label, text, color, sub, bg = C.card, border }: { label: string; text: string; color: string; sub?: string; bg?: string; border?: string }) {
  return (
    <View style={[s.card, { backgroundColor: bg, borderColor: border ?? `${color}73` }]}>
      <Text style={[s.cardLabel, { color }]}>{label}</Text>
      <Text style={s.cardText}>{text}</Text>
      {!!sub && <Text style={s.cardSub}>{sub}</Text>}
    </View>
  );
}

export type Row = { key?: string; title: string; sub?: string; color: string; icon: Icon; tag?: string; tagColor?: string; onPress?: () => void; children?: ReactNode };
export function List({ items }: { items: Row[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((r, i) => (
        <View key={r.key ?? `${r.title}${i}`} style={[s.row, { borderColor: r.onPress ? C.line : 'transparent' }]}>
          <Pressable onPress={r.onPress} disabled={!r.onPress} accessibilityRole={r.onPress ? 'button' : undefined} accessibilityLabel={r.title} style={s.rowMain}>
            <View style={[s.rowIcon, { backgroundColor: `${r.color}24` }]}><Ionicons name={r.icon} size={18} color={r.color} /></View>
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
        <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: value === k }} style={[s.segItem, value === k && { backgroundColor: C.lime }]}>
          <Text style={[s.segText, { color: value === k ? C.ink : 'rgba(255,255,255,0.8)' }]}>{label}</Text>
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
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.chip, on && { backgroundColor: C.lime, borderColor: C.lime }]}>
            <Text style={[s.chipText, { color: on ? C.ink : 'rgba(255,255,255,0.85)' }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export type CalRow = { day: string; date: string; title: string; sub: string; status: string; color: string; onPress?: () => void };
export function Calendar({ items }: { items: CalRow[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((c, i) => (
        <View key={`${c.day}${c.date}${i}`} style={s.cal}>
          <View style={{ width: 48, alignItems: 'center' }}>
            <Text style={[s.calDay, { color: c.color }]}>{c.day}</Text>
            <Text style={s.calDate}>{c.date}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.rowTitle}>{c.title}</Text>
            <Text style={s.rowSub}>{c.sub}</Text>
          </View>
          <View style={[s.calBtn, { backgroundColor: `${c.color}29` }]}><Text style={[s.calBtnText, { color: c.color }]}>{c.status}</Text></View>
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
      {!!cta && <Pressable onPress={onPress} accessibilityRole="button" style={s.creamCta}><Text style={s.creamCtaText}>{cta}</Text></Pressable>}
    </View>
  );
}

export function Button({ text, primary, onPress, disabled }: { text: string; primary?: boolean; onPress?: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={[s.btn, primary ? { backgroundColor: C.lime, borderColor: C.lime } : { borderColor: 'rgba(255,255,255,0.4)' }]}>
      <Text style={[s.btnText, { color: primary ? C.ink : '#FFFFFF' }]}>{text}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: { padding: 16, gap: 16, paddingBottom: 40 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  headerTitle: { fontFamily: display.heavy, fontSize: 24, letterSpacing: -0.5, color: '#FFFFFF' },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  titleText: { fontFamily: display.heavy, fontSize: 28, letterSpacing: -0.5, color: '#FFFFFF' },
  tag: { height: 26, paddingHorizontal: 10, borderRadius: 10, justifyContent: 'center' },
  tagText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.7 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  sectionText: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: 'rgba(255,255,255,0.75)' },
  sectionAction: { fontSize: 13, fontWeight: '600', color: C.lime },
  lime: { padding: 18, borderRadius: 20, backgroundColor: C.lime, gap: 8 },
  limeLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: C.ink },
  limeTitle: { fontFamily: display.heavy, fontSize: 22, lineHeight: 25, color: C.ink },
  limeBody: { fontSize: 14, lineHeight: 20, color: C.ink },
  limeCta: { alignSelf: 'flex-start', marginTop: 4, minHeight: 40, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.ink, justifyContent: 'center' },
  limeCtaText: { color: C.lime, fontWeight: '800', fontSize: 14 },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: 16, paddingRight: 8, borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: 'rgba(198,255,26,0.35)' },
  promptText: { flex: 1, fontSize: 14, color: 'rgba(255,255,255,0.75)' },
  promptGo: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, gap: 6, padding: 14, borderRadius: 16, backgroundColor: C.card, borderWidth: 1 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tileLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.7, flexShrink: 1 },
  tileTitle: { fontSize: 15, fontWeight: '600', lineHeight: 20, color: '#FFFFFF' },
  tileSub: { fontSize: 12, lineHeight: 17, color: C.w },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 12, borderRadius: 14, backgroundColor: C.card },
  statL: { fontSize: 12, fontWeight: '600', color: C.w },
  statV: { fontSize: 16, fontWeight: '700', marginTop: 4, fontVariant: ['tabular-nums'] },
  card: { padding: 16, borderRadius: 16, borderWidth: 1 },
  cardLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  cardText: { fontSize: 15, fontWeight: '600', lineHeight: 21, color: '#FFFFFF', marginTop: 6 },
  cardSub: { fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  row: { borderRadius: 14, backgroundColor: C.card, borderWidth: 1, overflow: 'hidden' },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  rowIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  rowSub: { fontSize: 12, lineHeight: 17, color: C.w, marginTop: 2 },
  rowTag: { fontSize: 12, fontWeight: '700' },
  seg: { flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: C.card },
  segItem: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segText: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600' },
  cal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: C.card },
  calDay: { fontSize: 12, fontWeight: '700', letterSpacing: 0.7 },
  calDate: { fontFamily: display.heavy, fontSize: 22, color: '#FFFFFF' },
  calBtn: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
  calBtnText: { fontSize: 12, fontWeight: '700' },
  note: { fontSize: 12, lineHeight: 18, color: C.w },
  cream: { padding: 18, borderRadius: 20, backgroundColor: C.cream, gap: 6 },
  creamLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: C.cherry },
  creamTitle: { fontFamily: display.heavy, fontSize: 20, color: C.ink },
  creamBody: { fontSize: 14, lineHeight: 20, color: C.ink },
  creamCta: { alignSelf: 'flex-start', marginTop: 6, minHeight: 40, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.cherry, justifyContent: 'center' },
  creamCtaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  btn: { minHeight: 48, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnText: { fontWeight: '800', fontSize: 15 },
});
