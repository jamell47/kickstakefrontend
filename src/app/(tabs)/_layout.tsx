/**
 * Tab layout — premium custom tab bar (PS5/Discord-inspired).
 */
import { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { StyleSheet, Text, View, ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { invitationsApi } from '@/api';
import { useAuthStore } from '@/store/auth-store';

const TAB_META = {
  home: { icon: 'home', label: 'Home' },
  matches: { icon: 'game-controller', label: 'Matches' },
  invitations: { icon: 'mail', label: 'Invites' },
  wallet: { icon: 'wallet', label: 'Wallet' },
  leaderboard: { icon: 'podium', label: 'Rank' },
  profile: { icon: 'person', label: 'Profile' },
} as const;

type TabName = keyof typeof TAB_META;

function TabIcon({ name, color, focused, badge }: { name: TabName; color: ColorValue; focused: boolean; badge?: number }) {
  const meta = TAB_META[name];
  return (
    <View style={styles.iconWrap}>
      <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
        <Ionicons name={meta.icon as any} size={21} color={color} />
        {badge && badge > 0 ? (
          <View style={[styles.badge, { backgroundColor: BrandColors.kickstakeRed }]}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : String(badge)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.label, { color }]}>{meta.label}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const colors = useTheme();
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  // Route protection: redirect to login if not authenticated after hydration.
  // Check both token AND user to avoid race condition where token hasn't propagated yet.
  useEffect(() => {
    if (isHydrated && !token && !user?.id) {
      if (__DEV__) console.log('[AUTH] No token/user after hydration, redirecting to login');
      router.replace('/(auth)/login' as never);
    }
  }, [isHydrated, token, user, router]);

  // Live pending-invitation count for the Invitations tab badge.
  // Reuses the existing invitation query (no new global counter).
  const { data: invitationsData } = useQuery({
    queryKey: ['invitations', 'mine'],
    queryFn: () => invitationsApi.listMine(),
    staleTime: 15_000,
    enabled: !!token, // Only fetch if authenticated
  });
  const pendingInvitations = invitationsData?.data?.invitations?.length ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.backgroundElement,
            borderTopColor: colors.border,
          },
        ],
        tabBarActiveTintColor: BrandColors.kickstakeRed,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarShowLabel: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {(Object.keys(TAB_META) as TabName[]).map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name={name} color={color} focused={focused} badge={name === 'invitations' ? pendingInvitations : undefined} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    borderTopWidth: 1,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: 8,
    paddingBottom: 14,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { 
      width: 0, 
      height: -4 
    },
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    gap: 2,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  iconBox: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxActive: {
    backgroundColor: BrandColors.kickstakeRed + '22',
    borderRadius: Radius.full,
    padding: 5,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0A0A0C',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
  },
});
