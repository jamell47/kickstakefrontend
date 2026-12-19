/**
 * Login — premium auth screen with brand hero.
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginScreen() {
  const router = useRouter();
  const colors = useTheme();
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const user = useAuthStore((s) => s.user);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (user?.id) {
      router.replace('/(tabs)/home' as never);
    }
  }, [user?.id, router]);

  const handleLogin = async () => {
    // Navigation is handled by the useEffect above that watches user?.id.
    // This ensures the Zustand state update has propagated to all subscribers
    // (including the tabs layout's route protection) before navigation.
    await login(identifier.trim(), password);
  };

  return (
    <Screen scroll>
      <LinearGradient
        colors={[BrandColors.kickstakeRedDark, BrandColors.surface, BrandColors.kickstakeRedDark]}
        style={styles.hero}
      >
        <View style={styles.heroContent}>
          <View style={styles.logoWrap}>
            <Text style={styles.logoEmoji}>⚽</Text>
          </View>
          <Text style={styles.logoText}>KICKSTAKE</Text>
          <Text style={styles.heroSubtitle}>Play eFootball. Win real money via M-Pesa.</Text>
        </View>
      </LinearGradient>

      <View style={styles.form}>
        <Text style={[styles.title, { color: colors.text }]}>Welcome back 👋</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Log in to your Kickstake account
        </Text>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={[styles.errorText, { color: colors.red }]}>{error}</Text>
          </View>
        ) : null}

        <Input
          label="Email or username"
          placeholder="you@example.com"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          leftIcon={<Ionicons name="person-outline" size={18} color={colors.textSecondary} />}
        />

        <View style={styles.spacer} />

        <Input
          label="Password"
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPass}
          leftIcon={<Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />}
          rightIcon={
            <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={8}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textSecondary} />
            </Pressable>
          }
        />

        <View style={styles.spacer} />

        <Button title="Log in" onPress={handleLogin} loading={isLoading} size="lg" />

        <View style={styles.switchRow}>
          <Text style={{ color: colors.textSecondary }}>New to Kickstake?</Text>
          <Pressable onPress={() => router.push('/(auth)/register')} hitSlop={8}>
            <Text style={[styles.switchLink, { color: colors.primary }]}>Create an account</Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: Radius.xl,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  heroContent: { alignItems: 'center' },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: BrandColors.kickstakeRed + '33',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: BrandColors.kickstakeRed,
  },
  logoEmoji: { 
    fontSize: 34 
  },
  logoText: { 
    color: '#FFFFFF', 
    fontSize: 24, 
    fontWeight: '900', 
    letterSpacing: 2 
  },
  heroSubtitle: { 
    color: 'rgba(255,255,255,0.65)', 
    fontSize: 13.5, 
    fontWeight: '600', 
    marginTop: 6 
  },
  form: { 
    gap: 0, 
    width: '100%' 
  },
  title: { 
    fontSize: 26, 
    fontWeight: '800', 
    letterSpacing: -0.5 
  },
  subtitle: { 
    fontSize: 14, 
    marginTop: 4, 
    marginBottom: 20 
  },
  spacer: { 
    height: 14 
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    marginBottom: 16,
  },
  errorText: { 
    fontSize: 13.5, 
    fontWeight: '600', 
    flex: 1 
  },
  switchRow: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    gap: 6, 
    marginTop: 24 
  },
  switchLink: { 
    fontWeight: '700' 
  },
});

