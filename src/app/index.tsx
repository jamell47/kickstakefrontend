/**
 * Splash / auth gate — redirects to tabs if authenticated, else auth flow.
 */
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useAuthStore } from '@/store/auth-store';
import { useTheme } from '@/hooks/use-theme';
import { BrandColors } from '@/constants/theme';

export default function IndexScreen() {
  const router = useRouter();
  const colors = useTheme();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    const timer = setTimeout(() => {
router.replace(token ? '/(tabs)/home' : '/(auth)/login');
    }, 700);
    return () => clearTimeout(timer);
  }, [token, router]);

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background }]}>
      <Animated.View entering={FadeIn.duration(600)} style={styles.content}>
        <View style={styles.logoWrap}>
          <Text style={styles.logoEmoji}>⚽</Text>
        </View>
        <Text style={[styles.logoText, { color: colors.text }]}>
          KICK<Text style={{ color: BrandColors.royalBlue }}>STAKE</Text>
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
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { alignItems: 'center' },
  logoWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: BrandColors.navyLighter,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: BrandColors.royalBlue,
  },
  logoEmoji: { fontSize: 44 },
  logoText: { fontSize: 34, fontWeight: '900', letterSpacing: 1 },
  tagline: { fontSize: 14, fontWeight: '600', marginTop: 8, letterSpacing: 0.5 },
  loader: { marginTop: 32 },
});

