/**
 * Profile — premium profile card, real stats, progression, menu.
 */
import { useEffect, useState } from 'react';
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
import { XpBar } from '@/components/progression/XpBar';
import { PlayerCard } from '@/components/progression/PlayerCard';
import { TrophyCabinet } from '@/components/progression/TrophyCabinet';
import { BadgeGrid } from '@/components/progression/BadgeGrid';
import { NotificationBadge } from '@/components/ui/NotificationBadge';
import { progressionApi, usersApi } from '@/api';
import { useQuery } from '@tanstack/react-query';
import type { ProgressionResponse, ProgressionStats, PlayerBadge, TournamentTrophy, ActiveTitle, ActiveBanner, ActiveFrame, PlayerLevel } from '@/api/types';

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
  const updateNotificationSettings = useAuthStore((s) => s.updateNotificationSettings);
  const logout = useAuthStore((s) => s.logout);
  const [showBalance, setShowBalance] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(user?.notificationsEnabled ?? true);

  if (__DEV__) {
    console.log('[Profile] user:', user?.username, 'avatarId:', user?.avatarId);
  }

  useEffect(() => {
    if (user?.notificationsEnabled != null) {
      setPushEnabled(user.notificationsEnabled);
    }
  }, [user?.notificationsEnabled]);

  const togglePush = async () => {
    const next = !pushEnabled;
    setPushEnabled(next);
    await updateNotificationSettings(next);
  };

  const winRate = user && user.wins + user.losses > 0
    ? Math.round((user.wins / (user.wins + user.losses)) * 100)
    : 0;

  const progData = useQuery({
    queryKey: ['progression', user?.id],
    queryFn: () => progressionApi.getMyProgression(),
    enabled: !!user?.id,
  });

  const progression = progData.data?.data as ProgressionResponse['data'] | undefined;
  const stats = progression?.stats as ProgressionStats | undefined;
  const level = progression?.level as PlayerLevel | undefined;
  const activeTitle = progression?.activeTitle as ActiveTitle | null | undefined;
  const activeBanner = progression?.activeBanner as ActiveBanner | null | undefined;
  const activeFrame = progression?.activeFrame as ActiveFrame | null | undefined;
  const badges = (progression?.badges ?? []) as PlayerBadge[];
  const trophies = (progression?.trophies ?? []) as TournamentTrophy[];

  return (
    <Screen
      header={<Header title="Profile" subtitle={user?.email ?? ''} />}
    >
      {/* Profile card */}
      <LinearGradient colors={[BrandColors.kickstakeRedDark, BrandColors.surface]} style={styles.profileCard}>
      <View style={styles.profileTop}>
        <View style={styles.avatarWrapper}>
          <Avatar username={user?.username} uri={user?.avatarUrl} avatarId={user?.avatarId} size="xl" />
          {activeFrame && <View style={[styles.frameOverlay, { borderColor: BrandColors.gold }]} />}
        </View>
          <View style={styles.profileInfo}>
            <Text style={styles.username}>{user?.username ?? 'Player'}</Text>
            <View style={styles.badgeRow}>
              <Badge label={user?.role === 'ADMIN' ? 'Admin' : 'Player'} tone="blue" />
              <Badge label={`${user?.rating ?? 1000} ELO`} tone="gold" />
              {activeTitle && <Badge label={`"${activeTitle.name}"`} tone="navy" />}
            </View>
            {activeBanner && <Badge label={activeBanner.name} tone="gold" />}
          </View>
        </View>
        {level && <XpBar level={level.level} xp={level.xp} xpToNext={level.xpToNext} />}
        <View style={[styles.statsRow, { marginTop: 12 }]}>
          <View style={[styles.statTile, { backgroundColor: colors.backgroundElement }]}>
          <View style={styles.balanceRow}>
            <Text style={[styles.statTileValue, { color: BrandColors.greenLight }]}>
              {showBalance ? `KES ${(user?.balance ?? 0).toLocaleString('en-KE')}` : 'KES ••••••'}
            </Text>
            <Pressable
              onPress={() => setShowBalance((prev) => !prev)}
              style={({ pressed }) => [
                styles.eyeButton,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons
                name={showBalance ? 'eye' : 'eye-off'}
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>
          <Text style={[styles.statTileLabel, { color: colors.textSecondary }]}>Balance</Text>
        </View>
          <StatTile label="Wins" value={user?.wins ?? 0} color={BrandColors.gold} />
          <StatTile label="Win rate" value={`${winRate}%`} color={BrandColors.kickstakeRedLight} />
          {stats && <StatTile label="Level" value={stats.level} color={BrandColors.gold} />}
        </View>
      </LinearGradient>

      <Button
        title="Edit Profile"
        variant="outline"
        onPress={() => router.push('/avatar/pick' as never)}
        style={{ marginBottom: 16 }}
        icon="Edit"
        iconPosition="left"
      />

      {/* Competitive Stats */}
      {stats && (
        <View style={[styles.section, { backgroundColor: colors.backgroundElement }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Competitive Stats</Text>
          <View style={styles.statsGrid}>
            <StatTile label="Matches" value={stats.matchesPlayed} />
            <StatTile label="Wins" value={stats.wins} color={BrandColors.gold} />
            <StatTile label="Losses" value={stats.losses} color="#EF4444" />
            <StatTile label="Draws" value={stats.draws} />
            <StatTile label="Win Rate" value={`${Math.round(stats.winRate * 100)}%`} color={BrandColors.greenLight} />
            <StatTile label="Tournaments" value={stats.tournamentWins} color={BrandColors.gold} />
          </View>
        </View>
      )}

      {/* Trophies */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Trophy Cabinet</Text>
        <TrophyCabinet trophies={trophies} />
      </View>

      {/* Badges */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Badges</Text>
        <BadgeGrid badges={badges} />
      </View>

      {/* Menu */}
      <View style={styles.menu}>
        <Pressable onPress={() => router.push('/notifications' as never)} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <NotificationBadge size={20} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Notifications</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={togglePush} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Push Notifications</Text>
          <View style={[styles.toggle, { backgroundColor: pushEnabled ? BrandColors.kickstakeRed : colors.backgroundSelected }]}>
            <View style={[styles.toggleKnob, { transform: [{ translateX: pushEnabled ? 18 : 2 }] }]} />
          </View>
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

        <Pressable onPress={() => router.push('/(tabs)/leaderboard' as never)} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="podium-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Leaderboard</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable onPress={() => router.push('/hall-of-fame' as never)} style={[styles.menuItem, { backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.menuIcon, { backgroundColor: colors.backgroundSelected }]}>
            <Ionicons name="trophy-outline" size={20} color={colors.text} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.text }]}>Hall of Fame</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.logout}>
        <Button
          title="Log out"
          variant="destructive"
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
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  avatarWrapper: { position: 'relative' },
  frameOverlay: { position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderRadius: 999, borderWidth: 3 },
  profileInfo: { flex: 1 },
  username: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statTile: {
    flex: 1,
    borderRadius: Radius.md,
    padding: 12,
    alignItems: 'center',
  },
  statTileValue: { fontSize: 15, fontWeight: '900' },
  statTileLabel: { fontSize: 10.5, fontWeight: '700', marginTop: 2, textTransform: 'uppercase' },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyeButton: { padding: 2, borderRadius: 10 },
  section: { marginBottom: 16, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginLeft: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  logout: { marginTop: 8 },
  version: { textAlign: 'center', fontSize: 12, marginTop: 20 },
});
