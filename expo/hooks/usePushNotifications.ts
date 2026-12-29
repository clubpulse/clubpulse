import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { COMMUNITY_ENABLED } from '../constants/features';
import { routeForNotification } from '../lib/notificationRoute';
import { afterFirstStepsSync } from '../lib/stepsSync';
import { supabase } from '../lib/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    // Push doesn't work on simulator
    return null;
  }

  // Check existing permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  // Get the Expo push token
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return null;

  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  return tokenData.data;
}

/**
 * Registers push token and stores it in Supabase for server-side sends.
 * Returns the token and a boolean for whether push is enabled.
 * Nothing is asked until the person is signed in, and then only after the steps permission
 * sheet has been answered, so the two prompts appear one at a time.
 */
export function usePushNotifications(signedIn: boolean, accountLocked = false) {
  const router = useRouter();
  // Latest values for the listener, so a tap is judged against the current state and the listener is not re-registered
  const gate = useRef({ signedIn, accountLocked });
  gate.current = { signedIn, accountLocked };
  // Tap ids already acted on, so the cold-start response and the live listener cannot both navigate
  const handled = useRef<Set<string>>(new Set());
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    afterFirstStepsSync().then(() => (cancelled ? null : registerForPushNotifications())).then(async (token) => {
      if (!token || cancelled) return;
      setPushToken(token);
      setEnabled(true);

      // Store push token in the user's profile for server-side sends
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').update({
          push_token: token,
          push_platform: Platform.OS,
          push_updated_at: new Date().toISOString(),
        }).eq('id', user.id);
      }
    });

    // Listen for incoming notifications while app is open
    notificationListener.current = Notifications.addNotificationReceivedListener((_notification) => {
      // Could update badge count, refresh wallet, etc.
    });

    // A tap, while the app is open or in the background. The destination comes from notificationRoute.ts, never from the payload.
    const openFrom = (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handled.current.has(id)) return;
      handled.current.add(id);
      const path = routeForNotification(response.notification.request.content.data, {
        signedIn: gate.current.signedIn,
        communityEnabled: COMMUNITY_ENABLED,
        accountLocked: gate.current.accountLocked,
      });
      if (path) router.push(path);
    };
    responseListener.current = Notifications.addNotificationResponseReceivedListener(openFrom);
    // A tap that launched the app from closed. Read once after sign-in.
    Notifications.getLastNotificationResponseAsync().then((r) => { if (!cancelled) openFrom(r); }).catch(() => {});

    return () => {
      cancelled = true;
      if (notificationListener.current) notificationListener.current.remove();
      if (responseListener.current) responseListener.current.remove();
    };
  }, [signedIn]);

  return { pushToken, enabled };
}
