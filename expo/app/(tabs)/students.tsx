import { SafeAreaView } from 'react-native-safe-area-context';
import MyStudents from '../my-students';
import { colors } from '../../constants/theme';

export default function StudentsTab() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <MyStudents tab />
    </SafeAreaView>
  );
}
