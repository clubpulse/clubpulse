import { SafeAreaView } from 'react-native-safe-area-context';
import ParentControls from '../parent-controls';
import { colors } from '../../constants/theme';

export default function SafetyTab() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ParentControls />
    </SafeAreaView>
  );
}
