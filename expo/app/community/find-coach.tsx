// Find a Coach: the same people search as Find a Partner, already set to coaches.
// Adults only. The server still applies the age-band rules on every request.

import { StyleSheet, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FindAPartner } from '../../components/FindAPartner';
import { JuniorCommunity } from '../../components/JuniorCommunity';
import { CommunitySoon } from '../../components/CommunitySoon';
import { COMMUNITY_ENABLED } from '../../constants/features';
import { useRoles } from '../../hooks/useRoles';
import { colors } from '../../constants/theme';

export default function FindCoachScreen() {
  const { isJunior, loading } = useRoles();
  if (loading) {
    return <SafeAreaView style={styles.safe} edges={['bottom']}><View style={styles.center}><ActivityIndicator size="large" color={colors.brandSky} /></View></SafeAreaView>;
  }
  if (isJunior) {
    return <SafeAreaView style={styles.safe} edges={['bottom']}><View style={styles.pad}><JuniorCommunity tint="#60A5FA" /></View></SafeAreaView>;
  }
  if (!COMMUNITY_ENABLED) return <CommunitySoon kind="coach" />;
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FindAPartner focus="coach" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: { padding: 18 },
});
