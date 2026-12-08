// Partnerships: one tab, two views. My Partnerships is the people you have partnered with (tap to message);
// Find a Partner is the people search. The rules are the same as before the rename.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { FindAPartner } from '../../components/FindAPartner';
import { MyPartnerships } from '../../components/MyPartnerships';
import { BLUE } from '../../lib/community';
import { colors, radius, spacing } from '../../constants/theme';

export default function PartnershipsScreen() {
  const { view: start } = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<'mine' | 'find'>(start === 'find' ? 'find' : 'mine');
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {([['mine', 'My Partnerships'], ['find', 'Find a Partner']] as const).map(([key, label]) => (
          <Pressable key={key} onPress={() => setView(key)} accessibilityRole="tab" accessibilityState={{ selected: view === key }} style={[styles.tab, view === key && { backgroundColor: BLUE }]}>
            <Text style={[styles.tabText, view === key && { color: '#04091A' }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {view === 'mine' ? <MyPartnerships /> : <FindAPartner />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tab: { flex: 1, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  tabText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
