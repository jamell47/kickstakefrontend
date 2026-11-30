/**
 * AvatarPicker — choose a preset KickStake avatar from the official library.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import { usersApi } from '@/api';
import { playSound } from '@/lib/sounds';
import { hapticMedium, hapticSuccess } from '@/lib/haptics';
import { AVATAR_IDS, DEFAULT_AVATAR_ID } from '@/constants/avatarRegistry';
import { getAvatarSource, isValidAvatarId } from '@/constants/avatarAssets';
import { useAuthStore } from '@/store/auth-store';

export default function AvatarPickerScreen() {
  const router = useRouter();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [selectedId, setSelectedId] = useState<string | null>(user?.avatarId || DEFAULT_AVATAR_ID);

  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: () => usersApi.getProfile(user!.id),
    enabled: !!user?.id,
  });

  const saveMutation = useMutation({
    mutationFn: (avatarId: string) => usersApi.selectAvatar(avatarId),
    onSuccess: (res) => {
      playSound('ready');
      hapticSuccess();
      if (__DEV__) console.log('[avatar-picker] save success:', res.data?.user?.username, 'avatarId:', res.data?.user?.avatarId);
      if (res.data?.user) {
        setUser(res.data.user);
      }
      queryClient.invalidateQueries({ queryKey: ['me'] });
      queryClient.invalidateQueries({ queryKey: ['progression'] });
      router.back();
    },
  });

  const handleSave = () => {
    if (!selectedId || !isValidAvatarId(selectedId)) return;
    saveMutation.mutate(selectedId);
  };

  const renderItem = (avatarId: string) => {
    const isSelected = selectedId === avatarId;
    return (
      <Pressable
        onPress={() => {
          setSelectedId(avatarId);
          hapticMedium();
        }}
        style={[
          styles.avatarItem,
          {
            backgroundColor: colors.backgroundElement,
            borderColor: isSelected ? BrandColors.kickstakeRed : colors.border,
            borderWidth: isSelected ? 3 : 1,
          },
          isSelected && styles.selectedItem,
        ]}
      >
        <Image source={getAvatarSource(avatarId)} style={styles.avatarImage} contentFit="cover" transition={200} />
        {isSelected && (
          <View style={styles.checkBadge}>
            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
          </View>
        )}
        <Text style={[styles.avatarId, { color: colors.textSecondary }]}>{avatarId.replace('avatar_', '#')}</Text>
      </Pressable>
    );
  };

  if (isLoading) {
    return (
      <Screen header={<Header title="Choose Avatar" showBack />}>
        <Loader text="Loading..." />
      </Screen>
    );
  }

  return (
    <Screen header={<Header title="Choose Avatar" showBack />}>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Choose your KickStake identity
      </Text>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.grid}>
        <View style={styles.row}>
          {AVATAR_IDS.map((avatarId) => (
            <View key={avatarId} style={styles.avatarItemWrapper}>
              {renderItem(avatarId)}
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Save Avatar"
          onPress={handleSave}
          loading={saveMutation.isPending}
          disabled={!selectedId}
          style={{ width: '100%' }}
          haptic
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    textAlign: 'center',
  },
  grid: {
    paddingBottom: 100,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  avatarItemWrapper: {
    width: '22%',
    aspectRatio: 1,
    marginBottom: 12,
  },
  avatarItem: {
    flex: 1,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  selectedItem: {
    shadowColor: BrandColors.kickstakeRed,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarImage: {
    width: '85%',
    aspectRatio: 1,
    borderRadius: Radius.md,
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: BrandColors.kickstakeRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarId: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(10,10,12,0.9)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
});
