import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useRouter } from 'expo-router';
import { notifyApi } from '@/api';
import { useAuthStore } from '@/store/auth-store';

/**
 * Present notifications while the app is in the foreground. Without this
 * handler, foreground pushes are silently dropped by expo-notifications on
 * both Android and iOS. Set once at module load.
 */
try {
  const Notifications = require('expo-notifications');
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
} catch {
  // expo-notifications not available in this environment
}

/**
 * Push notification registration + tap handling.
 *
 * Notes:
 *  - Registration is best-effort but is now LOGGED at every stage so push
 *    delivery problems can be debugged end-to-end.
 *  - We NEVER register an undefined/null token, and we NEVER silently swallow
 *    registration errors.
 *  - Tokens are re-registered when Expo rotates them (addPushTokenListener) and
 *    when the authenticated user changes (login / logout / switch account).
 *  - FCM tokens are handled separately via @react-native-firebase/messaging.
 */

// Tracks notification responses we've already acted on so a cold-start launch
// notification isn't handled twice (listener + getLastNotificationResponseAsync).
const handledNotificationIds = new Set<string>();

export function usePushNotifications() {
  const router = useRouter();
  const tokenRef = useRef<string | null>(null);
  const routerRef = useRef(router);
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const registerRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const fcmTokenRef = useRef<string | null>(null);
  const fcmListenerRef = useRef<() => void>(() => {});

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const registerExpoToken = useCallback(async () => {
    const isExpoGoAndroid = Platform.OS === 'android' && Constants.appOwnership === 'expo';
    if (isExpoGoAndroid) {
      console.log('[PUSH] Skipped Expo token: running in Expo Go on Android (use a dev/EAS build to receive push)');
      return;
    }

    const currentUser = useAuthStore.getState().user;
    const currentToken = useAuthStore.getState().token;
    if (!currentUser || !currentToken) {
      console.log('[PUSH] No authenticated user yet — skipping Expo token registration');
      return;
    }

    let Notifications: typeof import('expo-notifications');
    try {
      Notifications = require('expo-notifications');
    } catch {
      console.warn('[PUSH] expo-notifications not available');
      return;
    }

    try {
      console.log('[PUSH] Device:', Device.deviceName ?? Device.modelName ?? 'unknown', 'OS:', Platform.OS);

      const settings = await Notifications.getPermissionsAsync();
      console.log('[PUSH] Permission status:', settings.status);
      if (settings.status !== 'granted') {
        const request = await Notifications.requestPermissionsAsync();
        console.log('[PUSH] Permission after request:', request.status);
        if (request.status !== 'granted') {
          console.log('[PUSH] Push permission denied — cannot register Expo token');
          return;
        }
      }

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('kickstake-default', {
          name: 'KickStake',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          showBadge: true,
          sound: 'default',
        });
        console.log('[PUSH] Android notification channel "kickstake-default" ensured (MAX importance)');
      }

      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      console.log('[PUSH] Expo project ID:', projectId ?? '(undefined)');

      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      const token = tokenData?.data;
      if (!token) {
        console.warn('[PUSH] Expo push token is null/undefined — not registering');
        return;
      }

      console.log('[PUSH] Expo push token generated successfully');
      tokenRef.current = token;

      console.log('[PUSH] Registering Expo token with backend for user:', currentUser.id);
      const res = await notifyApi.registerPushToken(token, 'expo', 'android');
      console.log('[PUSH] Expo token registration response:', res?.data?.success ? 'success' : 'failed');
    } catch (err) {
      console.error('[PUSH] Expo token registration failed:', err instanceof Error ? err.message : err);
    }
  }, []);

  const registerFcmToken = useCallback(async () => {
    if (Platform.OS !== 'android') {
      console.log('[FCM] Skipped: FCM only supported on Android');
      return;
    }

    const isExpoGoAndroid = Constants.appOwnership === 'expo';
    if (isExpoGoAndroid) {
      console.log('[FCM] Skipped: running in Expo Go (use a dev/EAS build for FCM)');
      return;
    }

    const currentUser = useAuthStore.getState().user;
    const currentToken = useAuthStore.getState().token;
    if (!currentUser || !currentToken) {
      console.log('[FCM] No authenticated user yet — skipping FCM token registration');
      return;
    }

    try {
      console.log('[FCM] Initializing Firebase Messaging...');
      const messaging = require('@react-native-firebase/messaging').default;

      // Request notification permission
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.log('[FCM] Notification permission not granted');
        return;
      }

      console.log('[FCM] Permission granted:', authStatus);

      // Get FCM token
      const fcmToken = await messaging().getToken();
      if (!fcmToken) {
        console.warn('[FCM] FCM token is null/undefined — not registering');
        return;
      }

      console.log('[FCM] FCM token generated successfully');
      fcmTokenRef.current = fcmToken;

      console.log('[FCM] Registering FCM token with backend for user:', currentUser.id);
      const res = await notifyApi.registerPushToken(fcmToken, 'fcm', 'android');
      console.log('[FCM] Token registration response:', res?.data?.success ? 'success' : 'failed');

      // Set up token refresh listener
      const unsubscribe = messaging().onTokenRefresh(async (newToken: string) => {
        console.log('[FCM] Token refreshed:', newToken);
        fcmTokenRef.current = newToken;
        const currentUser = useAuthStore.getState().user;
        if (currentUser) {
          try {
            await notifyApi.registerPushToken(newToken, 'fcm', 'android');
            console.log('[FCM] Refreshed token registered successfully');
          } catch (err) {
            console.error('[FCM] Refreshed token registration failed:', err instanceof Error ? err.message : err);
          }
        }
      });
      fcmListenerRef.current = unsubscribe;

      // Handle foreground messages
      messaging().onMessage(async (remoteMessage: any) => {
        console.log('[FCM] Foreground message received:', remoteMessage.data);
        // Display local notification via expo-notifications so user sees it in foreground
        try {
          const Notifications = require('expo-notifications');
          await Notifications.scheduleNotificationAsync({
            content: {
              title: remoteMessage.notification?.title || remoteMessage.data?.title || 'KickStake',
              body: remoteMessage.notification?.body || remoteMessage.data?.body || 'New notification',
              data: remoteMessage.data,
              sound: 'default',
            },
            trigger: null, // Show immediately
          });
        } catch (e) {
          console.warn('[FCM] Failed to show foreground notification:', e instanceof Error ? e.message : e);
        }
      });

      // Handle background/quit state messages when app is opened from notification
      messaging().onNotificationOpenedApp(async (remoteMessage: any) => {
        console.log('[FCM] Notification opened app:', remoteMessage.data);
        handleFcmNotificationData(remoteMessage.data);
      });

      // Check if app was opened from a quit state notification
      const initialNotification = await messaging().getInitialNotification();
      if (initialNotification) {
        console.log('[FCM] Initial notification (cold start):', initialNotification.data);
        handleFcmNotificationData(initialNotification.data);
      }

    } catch (err) {
      console.error('[FCM] Token registration failed:', err instanceof Error ? err.message : err);
    }
  }, []);

  const handleFcmNotificationData = useCallback((data: Record<string, unknown>) => {
    const type = data?.type as string | undefined;
    const matchId = data?.matchId as string | undefined;

    // De-duplicate
    const id = data?.notificationId as string | undefined;
    if (id && handledNotificationIds.has(id)) return;
    if (id) handledNotificationIds.add(id);

    // An invitation opens the invitee's accept/decline view for that match.
    if (type === 'MATCH_INVITE' && matchId) {
      routerRef.current.push(`/match/invitation?id=${matchId}` as never);
      return;
    }

    if (matchId) {
      if (type === 'MATCH_START') {
        routerRef.current.push(`/match/play/${matchId}` as never);
      } else {
        routerRef.current.push(`/match/ready?matchId=${matchId}` as never);
      }
      return;
    }

    switch (type) {
      case 'WALLET':
      case 'DEPOSIT':
      case 'WITHDRAWAL':
      case 'WALLET_CREDIT':
      case 'MPESA_FAILED':
        routerRef.current.push('/(tabs)/wallet' as never);
        break;
      case 'MATCH_WIN':
      case 'MATCH_LOSS':
      case 'MATCH_DISPUTED':
      case 'ADMIN_DECISION':
      case 'MATCH_RESULT':
      case 'MATCH_START':
      case 'MATCH_CANCELLED':
      case 'MATCH_EXPIRED':
      case 'MATCH_JOIN':
      case 'ROOM_CODE':
      case 'MATCH_INVITE_DECLINED':
      case 'NEW_MATCH':
        routerRef.current.push(`/match/ready?matchId=${matchId ?? ''}` as never);
        break;
      case 'TOURNAMENT':
        routerRef.current.push('/(tabs)/matches' as never);
        break;
      default:
        break;
    }
  }, []);

  const register = useCallback(async () => {
    // Register both Expo and FCM tokens in parallel
    await Promise.all([
      registerExpoToken(),
      registerFcmToken(),
    ]);
  }, [registerExpoToken, registerFcmToken]);

  // Keep register function ref up to date
  useEffect(() => {
    registerRef.current = register;
  }, [register]);

  // Register when user changes (login, logout, hydrate)
  useEffect(() => {
    if (isHydrated && user) {
      if (__DEV__) console.log('[PUSH] User authenticated, registering push tokens');
      register();
    }
  }, [isHydrated, user?.id, register]);

  const handleNotificationResponse = useCallback(
    (response: { notification: { request: { content: { data: Record<string, unknown> }; identifier?: string } } }) => {
      // De-duplicate: a cold-start launch notification can be delivered both by
      // getLastNotificationResponseAsync() and the live listener.
      const id = response?.notification?.request?.identifier;
      if (id && handledNotificationIds.has(id)) return;
      if (id) handledNotificationIds.add(id);

      const data = response.notification.request.content.data as {
        type?: string;
        matchId?: string;
        roomCode?: string;
        screen?: string;
      };
      const type = data?.type;
      const matchId = data?.matchId;

      // An invitation opens the invitee's accept/decline view for that match.
      if (type === 'MATCH_INVITE' && matchId) {
        routerRef.current.push(`/match/invitation?id=${matchId}` as never);
        return;
      }

      if (matchId) {
        if (type === 'MATCH_START') {
          routerRef.current.push(`/match/play/${matchId}` as never);
        } else {
          routerRef.current.push(`/match/ready?matchId=${matchId}` as never);
        }
        return;
      }

      switch (type) {
        case 'WALLET':
        case 'DEPOSIT':
        case 'WITHDRAWAL':
        case 'WALLET_CREDIT':
        case 'MPESA_FAILED':
          routerRef.current.push('/(tabs)/wallet' as never);
          break;
        case 'MATCH_WIN':
        case 'MATCH_LOSS':
        case 'MATCH_DISPUTED':
        case 'ADMIN_DECISION':
        case 'MATCH_RESULT':
        case 'MATCH_START':
        case 'MATCH_CANCELLED':
        case 'MATCH_EXPIRED':
        case 'MATCH_JOIN':
        case 'ROOM_CODE':
        case 'MATCH_INVITE_DECLINED':
        case 'NEW_MATCH':
          routerRef.current.push(`/match/ready?matchId=${matchId ?? ''}` as never);
          break;
        case 'TOURNAMENT':
          routerRef.current.push('/(tabs)/matches' as never);
          break;
        default:
          break;
      }
    },
    []
  );

  useEffect(() => {
    register();

    let sub: { remove: () => void } | null = null;
    let tokenSub: { remove: () => void } | null = null;
    const isExpoGoAndroid = Platform.OS === 'android' && Constants.appOwnership === 'expo';
    if (!isExpoGoAndroid) {
      try {
        const Notifications = require('expo-notifications');
        sub = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);
        // Re-register when Expo rotates the push token.
        tokenSub = Notifications.addPushTokenListener((token: { data: string }) => {
          if (token?.data) {
            console.log('[Push] Token rotated by Expo — re-registering:', token.data);
            tokenRef.current = token.data;
            notifyApi
              .registerPushToken(token.data, 'expo', 'android')
              .then((res) => console.log('[Push] Rotated token registration response:', JSON.stringify(res?.data ?? res)))
              .catch((e) => console.error('[Push] Rotated token registration failed:', e instanceof Error ? e.message : e));
          }
        });

        // Handle a notification that launched the app from a killed/background
        // state. On some Android versions the live listener does not fire for
        // cold starts, so we also read the launch notification explicitly.
        Notifications.getLastNotificationResponseAsync()
          .then((last: any) => {
            if (last) handleNotificationResponse(last as never);
          })
          .catch(() => {});
      } catch {
        // ignore
      }
    }

    return () => {
      sub?.remove();
      tokenSub?.remove();
      fcmListenerRef.current();
    };
  }, [register, handleNotificationResponse]);

  const refresh = useCallback(() => {
    if (__DEV__) console.log('[PUSH] Refreshing push notification registration');
    registerRef.current();
  }, []);

  return { register, refresh };
}