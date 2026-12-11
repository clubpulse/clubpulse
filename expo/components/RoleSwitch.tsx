// The role name under the greeting. With more than one role it opens a short list of the roles
// this person may use. The list is the same one Profile uses (useViewRole).

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ROLE_NAME } from '../lib/homeCards';
import type { PageRole } from '../lib/rolePages';
import { colors, radius, spacing } from '../constants/theme';

export function RoleSwitch({ role, pages, onPick }: { role: PageRole; pages: PageRole[]; onPick: (role: PageRole) => void }) {
  const [open, setOpen] = useState(false);
  const label = ROLE_NAME[role].toUpperCase();
  if (pages.length < 2) return <Text style={styles.label}>{label}</Text>;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${ROLE_NAME[role]}. Switch role`}
        accessibilityHint="Opens your other roles"
        style={({ pressed }) => [styles.pill, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.label}>{label}</Text>
        <Ionicons name="chevron-down" size={13} color={colors.textMuted as string} />
      </Pressable>
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Switch role</Text>
          {pages.map((r) => {
            const on = r === role;
            return (
              <Pressable
                key={r}
                onPress={() => { onPick(r); setOpen(false); }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && { opacity: 0.75 }]}
              >
                <Text style={[styles.rowText, on && { color: colors.white }]}>{ROLE_NAME[r]}</Text>
                {on && <Ionicons name="checkmark" size={18} color={colors.white} />}
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: colors.textMuted as string },
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, marginTop: 2, minHeight: 28 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: colors.background, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    borderWidth: 1, borderColor: colors.navyBorder, padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.sm,
  },
  sheetTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: colors.textMuted as string, marginBottom: 4 },
  row: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.04)',
  },
  rowOn: { backgroundColor: 'rgba(255,255,255,0.12)' },
  rowText: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.78)' },
});
