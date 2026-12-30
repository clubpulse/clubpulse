// The Academy lives inside its own tab. Opening the levels, a lesson or a page pushes onto this stack, so the footer
// stays on Academy and Back returns to the Academy list.
import { Stack } from 'expo-router';
import { colors } from '../../../constants/theme';

export default function AcademyStack() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '800' },
        headerBackTitle: 'Academy',
        contentStyle: { backgroundColor: (colors.background as string) ?? '#0A1024' },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
