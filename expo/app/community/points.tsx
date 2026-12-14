// Points Table: Scores at your club. The server leaves juniors off the list, and a junior
// caller is told the table is for adults.

import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { CommunityError } from '../../components/CommunityBits';
import { colors, display, fonts, radius, spacing } from '../../constants/theme';

type Table = { clubName: string | null; rows: { name: string; scores: number }[]; reason: 'junior' | 'none' | 'error' | null };

export default function PointsScreen() {
  const [table, setTable] = useState<Table | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setTable(await api<Table>('/api/club/points')); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load the points table.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {error && <CommunityError message={error} onSaved={load} />}
        {!table && !error && <ActivityIndicator size="large" color={colors.brandSky} />}
        {table?.reason === 'junior' && <Text style={styles.body}>The points table is for adults.</Text>}
        {table?.reason === 'none' && <Text style={styles.body}>You are not in a club yet.</Text>}
        {table?.reason === 'error' && <Text style={styles.body}>Could not load the points table.</Text>}
        {table && !table.reason && (
          <>
            <Text style={styles.club}>{table.clubName}</Text>
            <Text style={fonts.small}>Scores for taking part. Juniors are not listed.</Text>
            {table.rows.length === 0 && <Text style={styles.body}>No adult members to show yet.</Text>}
            {table.rows.map((row, i) => (
              <View key={`${row.name}-${i}`} style={styles.row}>
                <Text style={styles.rank}>{i + 1}</Text>
                <Text style={styles.name}>{row.name}</Text>
                <Text style={styles.scores}>{row.scores}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  club: { fontFamily: display.heavy, fontSize: 22, color: colors.white },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.navyLight, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  rank: { width: 28, fontWeight: '800', color: colors.gold },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.white },
  scores: { fontWeight: '800', color: colors.white },
});
