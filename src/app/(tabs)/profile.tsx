/**
 * Profile — user stats, avatar, logout, notifications link.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

function StatTile({ label, value, color }: { label: string; value: number | string; color?: string }) {
  const colors = useTheme();
  return (
    <View style={[styles.statTile, { backgroundColor: colors.backgroundElement }]}>
      <Text style={[styles.statTileValue, { color: color ?? colors.text }]}>{value}</Text>
      <Text style={[styles.statTileLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const winRate = user && user.wins + user.losses > 0
    ? Math.round((user.wins / (user.wins + user.losses)) * 100)
    : 0;

  return (
    <Screen
      header={<Header title="Profile" subtitle={user?.email ?? ''} />}
    >
      {/* Profile card */}
      <LinearGradient colors={[BrandColors.navy, BrandColors.navyLighter]} style={styles.profileCard}>
        <View style={styles.profileTop}>
          <Avatar username={user?.username} uri={user?.avatarUrl} size={72} />
          <View style={styles.profileInfo}>
            <Text style={styles.username}>{user?.username ?? 'Player'}</Text>
            <View style={styles.badgeRow}>
              <Badge label={user?.role === 'ADMIN' ? 'Admin' : 'Player'} tone="blue" />
              <Badge label={`${user?.rating ?? 1000} ELO`} tone="gold" />
            </View>
          </View>
        </View>
        <View style={styles.statsRow}>
          <StatTile label="Balance" value={`KES ${(user?.balance ?? 0).toLocaleString('en-KE')}`} color={BrandColors.greenLight} />
          <StatTile label="Wins" value={user?.wins ?? 0} color={BrandColors.gold} />
          <StatTile label="Win rate" value={`${winRate}%`} color={BrandColors.royalBlueLight} />
        </View>
      </LinearGradient>

      {/* Menu */}
      <View style={styles.menu}>
        <Pressable onPress={() => router.push('/notifications' as never)} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Notifications</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={() => router.push('/(tabs)/wallet')} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="wallet-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Wallet & M-Pesa</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={() => router.push('/match/create' as never)} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="add-circle-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Create a match</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={() => router.push('/leaderboard' as never)} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="podium-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Leaderboard</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.logout}>
        <Button
          title="Log out"
          variant="danger"
          onPress={() => {
            logout();
            router.replace('/(auth)/login');
          }}
        />
      </View>

      <Text style={[styles.version, { color: colors.textSecondary }]}>Kickstake v1.0.0 · eFootball Money League</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    borderRadius: Radius.xl,
    padding: 24,
    marginBottom: 16,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  profileInfo: { flex: 1 },
  username: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statTile: {
    flex: 1,
    borderRadius: Radius.md,
    padding: 12,
    alignItems: 'center',
  },
  statTileValue: { fontSize: 15, fontWeight: '900' },
  statTileLabel: { fontSize: 10.5, fontWeight: '700', marginTop: 2, textTransform: 'uppercase' },
  menu: { gap: 8, marginBottom: 16 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
  },
  menuIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '700' },
  logout: { marginTop: 8 },
  version: { textAlign: 'center', fontSize: 12, marginTop: 20 },
});

