/**
 * Notifications — in-app notification feed (real API).
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { notificationsApi } from '@/api';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import type { AppNotification } from '@/api/types';

function NotificationRow({ n, index }: { n: AppNotification; index: number }) {
  const colors = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const icons: Record<string, string> = {
    WELCOME: '👋',
    MATCH_JOIN: '🙌',
    MATCH_START: '🚀',
    MATCH_RESULT: '🏆',
    MATCH_CANCELLED: '⚠️',
    DEPOSIT: '💰',
    NEW_MATCH: '🔥',
    MATCH_INVITE: '💌',
    MATCH_INVITE_DECLINED: '🚫',
    MPESA_FAILED: '🚨',
    WITHDRAWAL: '💸',
    TOURNAMENT: '🏆',
    MATCH_TIME_UP: '⏰',
    RESULT_SUBMISSION_CLOSED: '🔒',
    EVIDENCE_DEADLINE_WARNING: '⚠️',
    MATCH_DISPUTED: '⚖️',
    MATCH_WIN: '🏆',
    MATCH_LOSS: '😔',
    MATCH_EXPIRED: '⌛',
    ROOM_CODE: '🔢',
    ADMIN_DECISION: '🛡️',
    WALLET_CREDIT: '💳',
  };

  const markRead = useMutation({
    mutationFn: () => notificationsApi.markAsRead(n.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handlePress = () => {
    if (n.read) return;
    markRead.mutate();

    const data = n.data || {};
    const matchId = data.matchId as string | undefined;
    const type = n.type;

    if (type === 'MATCH_INVITE' && matchId) {
      router.push(`/match/invitation?id=${matchId}` as never);
    } else if (['MATCH_JOIN', 'MATCH_START', 'MATCH_RESULT', 'MATCH_CANCELLED', 'MATCH_EXPIRED', 'MATCH_DISPUTED', 'MATCH_TIME_UP', 'RESULT_SUBMISSION_CLOSED'].includes(type) && matchId) {
      router.push(`/match/ready?matchId=${matchId}` as never);
    } else if (['DEPOSIT', 'WALLET_CREDIT', 'MPESA_FAILED', 'WITHDRAWAL'].includes(type)) {
      router.push('/(tabs)/wallet' as never);
    } else if (type === 'TOURNAMENT') {
      router.push('/(tabs)/matches' as never);
    }
  };

  return (
    <Animated.View entering={FadeInUp.duration(300).delay(index * 40)}>
      <Pressable onPress={handlePress}>
        <View
          style={[
            styles.row,
            {
              backgroundColor: colors.backgroundElement,
              borderColor: colors.border,
              opacity: n.read ? 0.65 : 1,
            },
          ]}
        >
          <View style={styles.iconWrap}>
            <Text style={{ fontSize: 22 }}>{icons[n.type] ?? '🔔'}</Text>
          </View>
          <View style={styles.info}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {n.title}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={2}>
              {n.body}
            </Text>
            <Text style={[styles.date, { color: colors.textSecondary }]}>
              {new Date(n.createdAt).toLocaleString(undefined, {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </View>
          {!n.read ? <View style={styles.unreadDot} /> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const colors = useTheme();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(),
  });

  const markAll = useMutation({
    mutationFn: () => notificationsApi.readAll(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = data?.data.notifications ?? [];
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <Screen
      header={
        <Header
          title="Notifications"
          subtitle={unread > 0 ? `${unread} unread` : 'All caught up'}
          showBack
          right={
            unread > 0 ? (
              <Pressable onPress={() => markAll.mutate()}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Mark all read</Text>
              </Pressable>
            ) : undefined
          }
        />
      }
    >
      {isLoading ? (
        <Loader text="Loading notifications..." />
      ) : isError ? (
        <EmptyState
          icon={<Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load notifications"
          message="Check your connection."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="notifications-off-outline" size={36} color={colors.textSecondary} />}
          title="No notifications yet"
          message="Match updates, deposits, and winnings will show up here."
        />
      ) : (
        notifications.map((n, i) => <NotificationRow key={n.id} n={n} index={i} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  title: { fontSize: 15, fontWeight: '800' },
  body: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  date: { fontSize: 11, marginTop: 4 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
});

