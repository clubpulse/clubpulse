import { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoles } from '../../hooks/useRoles';
import { useViewRole } from '../../hooks/useViewRole';
import { Wide, WideWithSwipeBack } from '../../components/Wide';
import { useReducedMotion } from '../../components/Magic';
import { ROLE_TAB_NAMES, tabsFor, type TabIcon } from '../../lib/roleTabs';
import { colors, display } from '../../constants/theme';
import { api } from '../../lib/api';

// Screens that stay in the navigator so Home and the pillars can open them, but never sit on the footer.
// The active tab always reads in brand Lime on the dark footer, whichever role is being viewed.
const ACTIVE = colors.brandPrimary as string;
// Unselected tabs sit on navy. Ivory at 82% meets WCAG AA for the 12px labels and the icons.
const IDLE = 'rgba(245,244,239,0.82)';

const HIDDEN = ['coaching', 'shifts', 'games', 'profile', 'wallet', 'marketplace', 'companion'];

// Outline glyphs, the same line weight as the in-page icons. Filled Ionicons read as emoji.
const ICONS: Record<TabIcon, keyof typeof Ionicons.glyphMap> = {
  home: 'home-outline',
  analytics: 'analytics-outline',
  people: 'people-outline',
  heart: 'heart-outline',
  school: 'school-outline',
  film: 'film-outline',
  chat: 'chatbubbles-outline',
  calendar: 'calendar-outline',
  shield: 'shield-outline',
  'shield-checkmark': 'shield-checkmark-outline',
};

function TabGlyph({ name, color, on }: { name: keyof typeof Ionicons.glyphMap; color: string; on: boolean }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(on ? 1.08 : 1)).current;
  useEffect(() => {
    if (reduced) { scale.setValue(1); return; }
    Animated.spring(scale, { toValue: on ? 1.08 : 1, friction: 7, tension: 140, useNativeDriver: true }).start();
  }, [on, reduced, scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Ionicons name={name} color={color} size={22} />
    </Animated.View>
  );
}

function RoleTabBar({ state, navigation }: { state: { index: number; routes: Array<{ key: string; name: string }> }; navigation: { navigate: (name: string) => void } }) {
  const insets = useSafeAreaInsets();
  const { active, juniors, approvalQueue, isJunior } = useRoles();
  const { role } = useViewRole(active);
  const tabs = tabsFor(role, { junior: isJunior });
  const waiting = juniors.filter((j) => j.link_status === 'pending' || !j.consent_given).length;
  const focused = state.routes[state.index]?.name;
  // On Android the bar would ride up above the keyboard and cover the field being typed in
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const badge = (name: string) => {
    if (role === 'parent' && name === 'children') return waiting;
    if (role === 'parent' && name === 'safety') return waiting;
    if (role === 'admin' && name === 'welfare') return approvalQueue.length;
    if (name === 'community' && role !== 'parent') return waiting;
    return 0;
  };

  if (typing) return null;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6), paddingLeft: insets.left, paddingRight: insets.right }]}>
      {tabs.map((tab) => {
        const on = focused === tab.name;
        const n = badge(tab.name);
        return (
          <Pressable
            key={tab.name}
            onPress={() => { if (!on) navigation.navigate(tab.name); }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={n > 0 ? `${tab.title}, ${n} waiting` : tab.title}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
          >
            <View>
              <TabGlyph name={ICONS[tab.icon]} color={on ? ACTIVE : IDLE} on={on} />
              {n > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{n}</Text></View>}
            </View>
            <Text style={[styles.label, { color: on ? ACTIVE : IDLE }]} numberOfLines={1}>{tab.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { active, isJunior } = useRoles();
  const { role } = useViewRole(active);
  const router = useRouter();
  const segments = useSegments();
  const screen = segments[0] === '(tabs)' ? ((segments as string[])[1] ?? 'index') : null;
  const visible = new Set(tabsFor(role, { junior: isJunior }).map((t) => t.name));
  const roleRef = useRef(role);

  // New accounts answer the setup questions once. Any error leaves the app usable.
  useEffect(() => {
    let alive = true;
    api<{ completed?: boolean }>('/api/onboarding').then((s) => { if (alive && s?.completed === false) router.replace('/onboarding' as never); }).catch(() => {});
    return () => { alive = false; };
  }, [router]);

  // When the role changes, leave a footer screen that role does not have. A screen opened on
  // purpose (Coaches, say) stays put while the role stays the same.
  useEffect(() => {
    if (roleRef.current === role) return;
    roleRef.current = role;
    if (screen && ROLE_TAB_NAMES.includes(screen) && !tabsFor(role, { junior: isJunior }).some((t) => t.name === screen)) router.navigate('/(tabs)');
  }, [screen, role, router, isJunior]);

  // Coaches land on Students and parents on My Juniors, because Home is not on their footer.
  const first = tabsFor(role, { junior: isJunior })[0]?.name;
  useEffect(() => {
    if (role && first && first !== 'index' && (screen === 'index' || screen === null)) router.navigate(`/(tabs)/${first}` as never);
  }, [role, first, screen, router]);

  const show = (name: string) => (visible.has(name) ? {} : { href: null as null });

  return (
    <Tabs
      tabBar={(props) => <RoleTabBar state={props.state} navigation={props.navigation} />}
      backBehavior="history"
      screenLayout={({ children, route }) =>
        route.name === 'index' ? <Wide>{children}</Wide> : <WideWithSwipeBack>{children}</WideWithSwipeBack>}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', ...show('index') }} />
      <Tabs.Screen name="technique" options={{ title: 'Analysis', ...show('technique') }} />
      <Tabs.Screen name="clips" options={{ title: 'Reviews', ...show('clips') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', ...show('progress') }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', ...show('messages') }} />
      <Tabs.Screen name="students" options={{ title: 'Students', ...show('students') }} />
      <Tabs.Screen name="sessions" options={{ title: 'Sessions', ...show('sessions') }} />
      <Tabs.Screen name="children" options={{ title: 'My Juniors', ...show('children') }} />
      <Tabs.Screen name="club" options={{ title: 'Members', ...show('club') }} />
      <Tabs.Screen name="coaches" options={{ title: 'Coaches', ...show('coaches') }} />
      <Tabs.Screen name="wellness" options={{ title: 'Wellness', ...show('wellness') }} />
      <Tabs.Screen name="safety" options={{ title: 'Safety', ...show('safety') }} />
      <Tabs.Screen name="welfare" options={{ title: 'Welfare', ...show('welfare') }} />
      <Tabs.Screen name="community" options={{ title: 'Community', ...show('community') }} />
      <Tabs.Screen name="learn" options={{ title: 'Academy', ...show('learn') }} />
      {HIDDEN.map((name) => <Tabs.Screen key={name} name={name} options={{ href: null }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', backgroundColor: '#0A1024', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.10)',
    paddingTop: 6,
  },
  item: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontFamily: display.semi, fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  badge: {
    position: 'absolute', top: -4, right: -10, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3,
    backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
