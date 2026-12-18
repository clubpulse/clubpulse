// Home, 1:1 with the website's /dashboard: the same page in the tab, under the shared top bar. A player gets the website's
// Today | Progress | Schedule views (HomeTabs, TodayPlayer, PlayerProgress, PlayerSchedule) with the same blocks, copy and data;
// every other role gets that role's own dashboard. The page's greeting row is left out in the app because the top bar above
// already holds the role switcher. `app=home` tells the web view this is the Home tab, so /dashboard stays in it.
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebScreen from '../web';
import { TopBar } from '../../components/v6/TopBar';
import { useRoles } from '../../hooks/useRoles';
import { useViewRole } from '../../hooks/useViewRole';
import { colors } from '../../constants/theme';

export default function HomeScreen() {
  const { active } = useRoles();
  const { role } = useViewRole(active);
  const path = `/dashboard?${role ? `as=${role}&` : ''}app=home`;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <TopBar />
      <View style={{ flex: 1 }}>
        <WebScreen key={path} path={path} title="Home" />
      </View>
    </SafeAreaView>
  );
}
