// One role's page on its own screen. Home shows the same dashboard; this is where a link to a
// particular role lands.

import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { ROLE_PAGES, isPageRole, type PageRole } from '../../lib/rolePages';
import { RoleDashboard, useRolePage } from '../../components/RoleDashboard';
import { useHomeCards } from '../../components/HomeCards';
import { colors, spacing } from '../../constants/theme';

export default function RoleScreen() {
  const params = useLocalSearchParams<{ role: string }>();
  const role: PageRole = isPageRole(params.role) ? params.role : 'player';
  const page = ROLE_PAGES[role];
  const navigation = useNavigation();
  const { data, error, load } = useRolePage(role);
  const [child, setChild] = useState<string | null>(null);
  const home = useHomeCards(role, child);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { navigation.setOptions({ title: page.title }); }, [navigation, page.title]);

  const refresh = async () => { setRefreshing(true); await Promise.all([load(), home.load()]); setRefreshing(false); };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={page.from} />}>
        <RoleDashboard role={role} data={data} error={error} onRetry={load} cards={home.cards} children={home.children} child={child} onChild={setChild} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
});
