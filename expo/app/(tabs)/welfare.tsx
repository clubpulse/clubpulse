import { SafeAreaView } from 'react-native-safe-area-context';
import SafeguardingQueue from '../safeguarding-queue';
import { colors } from '../../constants/theme';

// Club admin, including the welfare officer's queue. There is no separate welfare role.
export default function WelfareTab() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <SafeguardingQueue />
    </SafeAreaView>
  );
}
