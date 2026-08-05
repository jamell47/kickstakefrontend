/**
 * Header — screen title bar with optional back nav, balance pill, notifications.
 */
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { formatKES } from '@/components/ui/MoneyText';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showBalance?: boolean;
  right?: React.ReactNode;
}

export function Header({ title, subtitle, showBack, showBalance, right }: HeaderProps) {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);

  return (
    <Animated.View entering={FadeInDown.duration(300)} style={styles.wrap}>
      <View style={styles.row}>
        {showBack ? (
          <Pressable onPress={() => router.back()} style={[styles.iconBtn, { backgroundColor: colors.backgroundElement }]}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
        ) : null}
        <View style={styles.titles}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>
          {showBalance ? (
            <View style={[styles.balancePill, { backgroundColor: BrandColors.green + '1A' }]}>
              <Text style={[styles.balanceText, { color: BrandColors.greenLight }]}>
                {formatKES(user?.balance ?? 0)}
              </Text>
            </View>
          ) : null}
          {right}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: { flex: 1 },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balancePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  balanceText: { fontSize: 13, fontWeight: '800' },
});

