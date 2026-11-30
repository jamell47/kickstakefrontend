/**
 * Root layout — providers (React Query, auth bootstrap), themed Stack navigation.
 *
 * Implements a root-level match lock: when a PLAYING/IN_PROGRESS match exists,
 * an ActiveMatchLockScreen overlay covers the entire app, hiding tabs and
 * intercepting the Android back button. The lock persists across app
 * background/foreground cycles until the backend reports the match has ended.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuthStore } from '@/store/auth-store';
import { useTheme } from '@/hooks/use-theme';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { useActiveMatchLock } from '@/hooks/use-active-match-lock';
import { ActiveMatchLockScreen } from '@/components/match/ActiveMatchLockScreen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function MainContent() {
  const scheme = useColorScheme();
  const colors = useTheme();
  const router = useRouter();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const [booted, setBooted] = useState(false);
  const [lastLockedMatchId, setLastLockedMatchId] = useState<string | null>(null);

  // Register push notifications + deep-link navigation (calls register after auth).
  const { refresh: refreshPushNotifications } = usePushNotifications();

  // Active match lock — queries /api/matches/active and keeps the user
  // locked inside the match screen when a PLAYING/IN_PROGRESS match exists.
  const { activeMatch, isActive, isLoading: isLockLoading } = useActiveMatchLock();

  useEffect(() => {
    // Wait for Zustand hydration to complete before booting
    if (!isHydrated) {
      if (__DEV__) console.log('[AUTH] Root layout waiting for hydration...');
      return;
    }
    if (__DEV__) console.log('[AUTH] Root layout: hydrated, calling fetchMe');
    fetchMe().finally(() => setBooted(true));
  }, [fetchMe, isHydrated]);

  // Re-register push notifications when auth state changes after hydration
  useEffect(() => {
    if (booted && isHydrated) {
      if (__DEV__) console.log('[PUSH] Refreshing push notifications after auth state change');
      refreshPushNotifications();
    }
  }, [booted, isHydrated, refreshPushNotifications]);

  // Track the matchId so that when the lock is released (match transitions
  // from PLAYING → RESULT_PENDING/UNDER_REVIEW), we can navigate the user
  // to the correct match result screen.
  useEffect(() => {
    if (isActive && activeMatch?.id) {
      setLastLockedMatchId(activeMatch.id);
    } else if (!isActive && lastLockedMatchId && booted && isHydrated) {
      // Match transitioned out of PLAYING — navigate to the match result screen.
      router.replace(`/match/ready?matchId=${lastLockedMatchId}` as never);
      setLastLockedMatchId(null);
    }
  }, [isActive, activeMatch, lastLockedMatchId, booted, isHydrated, router]);

  // While auth is loading, render the normal stack (splash / login flow)
  if (!isHydrated || !booted || isLockLoading) {
    return (
      <>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="intro" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="(auth)" />
        </Stack>
      </>
    );
  }

  return (
    <>
      <StatusBar style={isActive ? 'light' : scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="intro" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="landing" options={{ presentation: 'card', animation: 'fade' }} />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="match/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="match/play/[matchId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="match/ready" options={{ presentation: 'card' }} />
        <Stack.Screen name="match/create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="match/match-created" options={{ presentation: 'card' }} />
        <Stack.Screen name="match/invite/[matchId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="match/invitation" options={{ presentation: 'modal' }} />
        <Stack.Screen name="match/invitation-sent/[matchId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="match/accepted/[matchId]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="avatar/pick" options={{ presentation: 'modal' }} />
        <Stack.Screen name="hall-of-fame" options={{ presentation: 'card' }} />
      </Stack>

      {/* Match lock overlay — covers the entire screen when a match is active */}
      {isActive && activeMatch && (
        <View style={StyleSheet.absoluteFill}>
          <ActiveMatchLockScreen match={activeMatch} />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <MainContent />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

