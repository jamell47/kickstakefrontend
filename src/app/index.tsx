/**
 * Splash / intro gate — redirects to intro video on first launch,
 * otherwise follows existing auth routing.
 *
 * IMPORTANT: Waits for Zustand hydration to complete before reading token,
 * otherwise a logged-in user could be routed to landing during the brief
 * window before AsyncStorage rehydration completes.
 */
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '@/store/auth-store';
import { useTheme } from '@/hooks/use-theme';
import { BrandColors } from '@/constants/theme';

const SKIP_KEY = '@kickstake_intro_skipped';

export default function IndexScreen() {
  const router = useRouter();
  const colors = useTheme();
  const token = useAuthStore((s) => s.token);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    let mounted = true;

    const boot = async () => {
      // Wait for Zustand to rehydrate from AsyncStorage before routing
      // This prevents routing to landing when a valid token exists but
      // hasn't been loaded from storage yet
      if (!isHydrated) {
        if (__DEV__) console.log('[AUTH] Waiting for hydration...');
        return;
      }

      try {
        if (__DEV__) console.log('[AUTH] Hydration complete, token exists:', !!token);
        const skipped = await AsyncStorage.getItem(SKIP_KEY);
        if (!mounted) return;
        if (skipped) {
          router.replace((token ? '/(tabs)/home' : '/landing') as never);
        } else {
          router.replace('/intro' as never);
        }
      } catch {
        if (!mounted) return;
        router.replace((token ? '/(tabs)/home' : '/landing') as never);
      }
    };

    const timer = setTimeout(boot, 400);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [token, isHydrated, router]);

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background }]}>
      <Animated.View entering={FadeIn.duration(600)} style={styles.content}>
        <View style={styles.logoWrap}>
          <Text style={styles.logoEmoji}>⚽</Text>
        </View>
        <Text style={[styles.logoText, { color: colors.text }]}>
          KICK<Text style={{ color: BrandColors.kickstakeRed }}>STAKE</Text>
        </Text>
        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          eFootball · Real Money · M-Pesa
        </Text>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  content: { 
    alignItems: 'center' 
  },
  logoWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: BrandColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: BrandColors.kickstakeRed,
  },
  logoEmoji: { 
    fontSize: 44 
  },
  logoText: { 
    fontSize: 34, 
    fontWeight: '900', 
    letterSpacing: 1 
  },
  tagline: { 
    fontSize: 14, 
    fontWeight: '600', 
    marginTop: 8, 
    letterSpacing: 0.5 
  },
  loader: { 
    marginTop: 32 
  },
});
