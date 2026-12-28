// Phase 10B workspace kit: the flat, ruled building blocks the coach, parent and club screens share.
// Presentation only. Nothing here fetches, decides access or changes a handler: screens pass their own
// state and callbacks in. Sharp 8 pt panels, hairline rules, Barlow Condensed for figures and headings,
// tabular numerals, 44 pt touch targets, text labels beside every colour, and no motion beyond the
// press feedback the platform gives (so there is nothing to switch off for Reduce Motion).

import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator } from '../LogoLoader';
import { colors, display, radius, spacing, tabularNums, touch, ui, v7 } from '../../constants/theme';

export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info';
const TONE: Record<Tone, string> = {
  neutral: 'rgba(255,255,255,0.72)',
  good: colors.brandPrimary,
  warn: '#FBBF24',
  bad: colors.danger,
  info: '#60A5FA',
};
export const toneColour = (t: Tone) => TONE[t];

/** The page frame: safe area, keyboard avoidance, scrolling, optional pull to refresh, and a header. */
export function WsPage({ eyebrow, title, intro, onRefresh, children, edges = ['bottom'] }: {
  eyebrow?: string; title?: string; intro?: string; onRefresh?: () => Promise<void> | void; children: ReactNode; edges?: Array<'top' | 'bottom'>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <SafeAreaView style={s.safe} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={s.page}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          automaticallyAdjustKeyboardInsets
          refreshControl={onRefresh ? <RefreshControl refreshing={busy} tintColor={colors.white} onRefresh={async () => { setBusy(true); await onRefresh(); setBusy(false); }} /> : undefined}
        >
          {(!!title || !!eyebrow || !!intro) && (
            <View style={{ gap: 4 }}>
              {!!eyebrow && <Text style={s.eyebrow}>{eyebrow}</Text>}
              {!!title && <Text style={s.title} accessibilityRole="header">{title}</Text>}
              {!!intro && <Text style={s.intro}>{intro}</Text>}
            </View>
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={s.sectionLabel} accessibilityRole="header">{children}</Text>;
}

/** A flat panel. `accent` draws a 3 pt rule down the left edge in a tone colour; the meaning is always also in text. */
export function Panel({ children, accent, style, onPress, label }: {
  children: ReactNode; accent?: Tone; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string;
}) {
  const body = (
    <>
      {accent && <View style={[s.accent, { backgroundColor: TONE[accent] }]} />}
      <View style={s.panelBody}>{children}</View>
    </>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
        style={({ pressed }) => [s.panel, style, pressed && s.pressed]}>{body}</Pressable>
    );
  }
  return <View style={[s.panel, style]}>{body}</View>;
}

/** A status marker: a dot and a word, so the state never rests on colour alone. */
export function StatusTag({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  return (
    <View style={s.tag} accessible accessibilityLabel={label}>
      <View style={[s.dot, { backgroundColor: TONE[tone] }]} />
      <Text style={[s.tagText, { color: tone === 'neutral' ? TONE.neutral : TONE[tone] }]}>{label}</Text>
    </View>
  );
}

/** One ruled row: title, optional second line, optional trailing content. At least 56 pt tall when tappable. */
export function Row({ title, sub, leading, trailing, onPress, last, children }: {
  title: string; sub?: string; leading?: ReactNode; trailing?: ReactNode; onPress?: () => void; last?: boolean; children?: ReactNode;
}) {
  const inner = (
    <>
      <View style={s.rowMain}>
        {leading}
        <View style={{ flex: 1 }}>
          <Text style={s.rowTitle}>{title}</Text>
          {!!sub && <Text style={s.rowSub}>{sub}</Text>}
        </View>
        {trailing}
      </View>
      {children}
    </>
  );
  const style = [s.row, !last && s.rowRule];
  if (!onPress) return <View style={style}>{inner}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={sub ? `${title}. ${sub}` : title}
      style={({ pressed }) => [...style, pressed && s.pressed]}>{inner}</Pressable>
  );
}

/** A ruled list inside one panel. */
export function RowList({ children }: { children: ReactNode }) {
  return <View style={s.list}>{children}</View>;
}

export function Btn({ label, onPress, kind = 'secondary', busy, disabled, full, hint, a11yLabel }: {
  label: string; a11yLabel?: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger'; busy?: boolean; disabled?: boolean; full?: boolean; hint?: string;
}) {
  const off = !!disabled || !!busy;
  const fg = kind === 'primary' ? v7.carbon : kind === 'danger' ? colors.danger : colors.white;
  return (
    <Pressable
      onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={a11yLabel ?? label} accessibilityHint={hint}
      accessibilityState={{ disabled: off, busy: !!busy }}
      style={({ pressed }) => [
        s.btn,
        full ? { alignSelf: 'stretch' } : { alignSelf: 'flex-start' },
        kind === 'primary' && { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
        kind === 'secondary' && { borderColor: v7.ruleStrong },
        kind === 'danger' && { borderColor: 'rgba(248,113,113,0.55)' },
        off && { opacity: 0.5 },
        pressed && !off && s.pressed,
      ]}
    >
      <Text style={[s.btnText, { color: fg }]}>{busy ? `${label}…` : label}</Text>
    </Pressable>
  );
}

/** A selectable chip (a filter, a category, a child). Selected state is announced and drawn as a filled chip. */
export function Chip({ label, selected, onPress, tone = 'good' }: { label: string; selected?: boolean; onPress: () => void; tone?: Tone }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [s.chip, selected && { backgroundColor: TONE[tone], borderColor: TONE[tone] }, pressed && s.pressed]}>
      <Text style={[s.chipText, selected && { color: v7.carbon }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, ...input }: { label: string; hint?: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="rgba(255,255,255,0.55)"
        accessibilityLabel={label}
        {...input}
        style={[s.input, input.multiline && { minHeight: 140, textAlignVertical: 'top' }, input.style]}
      />
      {!!hint && <Text style={s.hint}>{hint}</Text>}
    </View>
  );
}

/** An inline message. Errors and successes are announced. */
export function Notice({ tone = 'info', title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  return (
    <View style={[s.notice, { borderLeftColor: TONE[tone] }]}
      accessibilityRole={tone === 'bad' ? 'alert' : undefined} accessibilityLiveRegion={tone === 'bad' || tone === 'good' ? 'polite' : 'none'}>
      {!!title && <Text style={s.noticeTitle}>{title}</Text>}
      {typeof children === 'string' ? <Text style={s.noticeText}>{children}</Text> : children}
    </View>
  );
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <View style={s.state} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.white} />
      <Text style={s.stateText}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={s.empty}>
      <Text style={s.emptyTitle}>{title}</Text>
      {!!body && <Text style={s.stateText}>{body}</Text>}
    </View>
  );
}

export function ErrorState({ title = 'Could not load', message, onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  return (
    <View style={[s.empty, { borderColor: 'rgba(248,113,113,0.4)' }]} accessibilityRole="alert">
      <Text style={s.emptyTitle}>{title}</Text>
      {!!message && <Text style={s.stateText}>{message}</Text>}
      {onRetry && <Btn label="Try again" onPress={onRetry} />}
    </View>
  );
}

/** A figure with a caption: Barlow Condensed, tabular. */
export function Figure({ label, value, tone = 'neutral' }: { label: string; value: string | number; tone?: Tone }) {
  return (
    <View style={s.figure}>
      <Text style={[s.figureValue, tone !== 'neutral' && { color: TONE[tone] }]}>{value}</Text>
      <Text style={s.figureLabel}>{label}</Text>
    </View>
  );
}
export function FigureRow({ children }: { children: ReactNode }) {
  return <View style={s.figureRow}>{children}</View>;
}

/** A wrapping row of chips or buttons with consistent spacing. */
export function Wrap({ children }: { children: ReactNode }) {
  return <View style={s.wrap}>{children}</View>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl + spacing.lg },
  eyebrow: { fontSize: 12, fontFamily: ui.bold, letterSpacing: 0.8, textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' },
  title: { fontFamily: display.heavy, fontSize: 30, lineHeight: 34, color: colors.white, letterSpacing: -0.4 },
  intro: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.78)' },
  sectionLabel: { fontSize: 12, fontFamily: ui.bold, letterSpacing: 0.8, textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)', marginBottom: -6 },
  panel: { flexDirection: 'row', backgroundColor: v7.carbon, borderRadius: radius.md, borderWidth: 1, borderColor: v7.rule, overflow: 'hidden' },
  accent: { width: 3 },
  panelBody: { flex: 1, padding: spacing.lg, gap: spacing.sm },
  pressed: { backgroundColor: 'rgba(255,255,255,0.06)' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tagText: { fontSize: 12, fontFamily: ui.bold, letterSpacing: 0.3 },
  list: { backgroundColor: v7.carbon, borderRadius: radius.md, borderWidth: 1, borderColor: v7.rule, overflow: 'hidden' },
  row: { minHeight: 56, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, justifyContent: 'center', gap: spacing.sm },
  rowRule: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: v7.ruleStrong },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowTitle: { fontSize: 16, fontFamily: ui.semi, color: colors.white },
  rowSub: { fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.72)', marginTop: 2, ...tabularNums },
  btn: { minHeight: touch.min + 4, paddingHorizontal: 18, borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15, fontFamily: ui.bold },
  chip: { minHeight: touch.min, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: v7.ruleStrong, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 14, fontFamily: ui.bold, color: colors.white },
  fieldLabel: { fontSize: 13, fontFamily: ui.semi, color: 'rgba(255,255,255,0.85)' },
  input: { minHeight: touch.min + 4, borderWidth: 1, borderColor: v7.ruleStrong, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.white, backgroundColor: v7.carbon },
  hint: { fontSize: 12, color: 'rgba(255,255,255,0.72)' },
  notice: { borderLeftWidth: 3, backgroundColor: v7.graphite, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
  noticeTitle: { fontSize: 14, fontFamily: ui.bold, color: colors.white },
  noticeText: { fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.85)' },
  state: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  stateText: { fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.78)', textAlign: 'center' },
  empty: { gap: spacing.sm, alignItems: 'flex-start', padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: v7.rule, backgroundColor: v7.carbon },
  emptyTitle: { fontSize: 16, fontFamily: ui.bold, color: colors.white },
  figureRow: { flexDirection: 'row', borderRadius: radius.md, borderWidth: 1, borderColor: v7.rule, backgroundColor: v7.carbon, overflow: 'hidden' },
  figure: { flex: 1, paddingVertical: spacing.md, paddingHorizontal: spacing.md, gap: 2, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: v7.ruleStrong },
  figureValue: { fontFamily: display.heavy, fontSize: 30, lineHeight: 32, color: colors.white, fontVariant: ['tabular-nums'] },
  figureLabel: { fontSize: 11, fontFamily: ui.bold, letterSpacing: 0.5, textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
