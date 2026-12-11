import { SafeAreaView } from 'react-native-safe-area-context';
import WebScreen from '../web';
import { colors } from '../../constants/theme';

// Coach: review a clip. The analyse page is the same one Home's cards open.
export default function ClipsTab() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <WebScreen path="/analyse" title="Review clips" camera />
    </SafeAreaView>
  );
}
