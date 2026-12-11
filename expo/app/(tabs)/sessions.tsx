import { SafeAreaView } from 'react-native-safe-area-context';
import WebScreen from '../web';
import { colors } from '../../constants/theme';

// Coach: sessions they run. The coaching page, on the coach side.
export default function SessionsTab() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <WebScreen path="/coaching?tab=coach" title="Sessions" />
    </SafeAreaView>
  );
}
