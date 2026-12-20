/**
 * Register — create account with optional M-Pesa phone.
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

export default function RegisterScreen() {
  const router = useRouter();
  const colors = useTheme();
  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const user = useAuthStore((s) => s.user);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (user?.id) {
      router.replace('/(tabs)/home' as never);
    }
  }, [user?.id, router]);

  const handleRegister = async () => {
    // Navigation is handled by the useEffect above that watches user?.id.
    // This ensures the Zustand state update has propagated to all subscribers
    // (including the tabs layout's route protection) before navigation.
    await register({ username: username.trim(), email: email.trim(), password, phone: phone.trim() || undefined });
  };

  return (
    <Screen scroll>
      <LinearGradient
        colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]}
        style={styles.hero}
      >
        <Text style={styles.heroEmoji}>🎮</Text>
        <Text style={styles.heroTitle}>Join the arena</Text>
        <Text style={styles.heroSubtitle}>Create your Kickstake account in seconds</Text>
      </LinearGradient>

      <View style={styles.form}>
        <Text style={[styles.title, { color: colors.text }]}>Sign up</Text>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={[styles.errorText, { color: colors.red }]}>{error}</Text>
          </View>
        ) : null}

        <Input
          label="Username"
          placeholder="e.g. R9Legend"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          leftIcon={<Ionicons name="at-outline" size={18} color={colors.textSecondary} />}
        />

        <View style={styles.spacer} />

        <Input
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textSecondary} />}
        />

        <View style={styles.spacer} />

        <Input
          label="M-Pesa phone (optional)"
          placeholder="07XX XXX XXX"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          hint="Required for deposits & withdrawals"
          leftIcon={<Ionicons name="phone-portrait-outline" size={18} color={colors.textSecondary} />}
        />

        <View style={styles.spacer} />

        <Input
          label="Password"
          placeholder="Min 6 characters"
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

        <Button title="Create account" onPress={handleRegister} loading={isLoading} size="lg" />

        <View style={styles.switchRow}>
          <Text style={{ color: colors.textSecondary }}>Already have an account?</Text>
          <Pressable onPress={() => router.push('/(auth)/login')} hitSlop={8}>
            <Text style={[styles.switchLink, { color: colors.primary }]}>Log in</Text>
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
  heroEmoji: { 
    fontSize: 42, 
    marginBottom: 8 
  },
  heroTitle: { 
    color: '#FFFFFF', 
    fontSize: 24, 
    fontWeight: '900', 
    letterSpacing: -0.5 
  },
  heroSubtitle: { 
    color: 'rgba(255,255,255,0.75)', 
    fontSize: 13.5, 
    fontWeight: '600', 
    marginTop: 4 
  },
  form: { 
    width: '100%' 
  },
  title: { 
    fontSize: 26, 
    fontWeight: '800', 
    letterSpacing: -0.5, 
    marginBottom: 16 
  },
  spacer: { 
    height: 14 },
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

