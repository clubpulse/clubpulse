// Wellness lives inside its own tab. Opening a section pushes onto this stack, so the footer stays on Wellness and
// Back returns to the list of six. (A section opened from the root stack would hide the footer.)
import { Stack } from 'expo-router';
import { colors } from '../../../constants/theme';

export default function WellnessStack() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '800' },
        headerBackTitle: 'Wellness',
        contentStyle: { backgroundColor: (colors.background as string) ?? '#0A1024' },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
