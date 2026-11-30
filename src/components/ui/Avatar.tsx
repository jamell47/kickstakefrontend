/**
 * UI — Avatar
 *
 * A user avatar with online status indicator, multiple sizes,
 * and optional image fallback.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle, Text, ImageSourcePropType } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './Icon';
import { getAvatarSource, isValidAvatarId } from '@/constants/avatarAssets';
import type { AvatarId } from '@/constants/avatarRegistry';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type OnlineStatus = 'online' | 'offline' | 'away' | 'busy' | 'dnd';

export interface AvatarProps {
  source?: string | { uri: string } | null;
  uri?: string | { uri: string } | null;
  avatarId?: AvatarId | string | null;
  fallback?: React.ReactNode;
  username?: string;
  size?: AvatarSize;
  status?: OnlineStatus;
  statusPosition?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  statusSize?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

const sizeConfig: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
  xxl: 96,
};

const statusColor: Record<OnlineStatus, string> = {
  online: '#10B981',
  offline: '#6B7280',
  away: '#F59E0B',
  busy: '#EF4444',
  dnd: '#F59E0B',
};

const statusSizeConfig: Record<'sm' | 'md' | 'lg', number> = {
  sm: 8,
  md: 10,
  lg: 12,
};

const statusBorderWidth: Record<'sm' | 'md' | 'lg', number> = {
  sm: 1.5,
  md: 2,
  lg: 2,
};

export const Avatar: React.FC<AvatarProps> = ({
  source,
  uri,
  avatarId,
  fallback,
  username,
  size = 'md',
  status,
  statusPosition = 'bottom-right',
  statusSize = 'md',
  style,
}) => {
  const theme = useTheme();
  const avatarSize = sizeConfig[size];
  const ss = statusSizeConfig[statusSize];
  const borderWidth = statusSizeConfig[statusSize];

  let imageUri: string | null = null;
  let imageSource: ImageSourcePropType | null = null;

  if (avatarId && isValidAvatarId(avatarId)) {
    imageSource = getAvatarSource(avatarId);
  } else if (avatarId) {
    imageUri = null;
  } else {
    const rawUri = typeof source === 'string' ? source : typeof source === 'object' && source?.uri ? source.uri : typeof uri === 'string' ? uri : uri?.uri;
    imageUri = rawUri ?? null;
  }

  if (__DEV__) {
    console.log('[Avatar]', { avatarId, hasImageSource: !!imageSource, hasImageUri: !!imageUri, username });
  }

  const renderImage = () => {
    if (!imageSource && !imageUri) {
      return null;
    }
    const src = imageSource || { uri: imageUri! };
    return (
      <Image
        source={src}
        style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}
        contentFit="cover"
        transition={200}
      />
    );
  };

  const renderFallback = () => {
    if (fallback) {
      return (
        <View style={[styles.avatar, styles.fallback, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: theme.surface }]}>
          {fallback}
        </View>
      );
    }
    const initial = username ? username.charAt(0).toUpperCase() : null;
    return (
      <View style={[styles.avatar, styles.fallback, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: theme.surface }, { justifyContent: 'center', alignItems: 'center' }]}>
        {initial ? (
          <Text style={[styles.fallbackText, { color: theme.textSecondary, fontSize: avatarSize * 0.4 }]}>{initial}</Text>
        ) : (
          <Icon name="User" size={avatarSize * 0.4} color={theme.textSecondary} />
        )}
      </View>
    );
  };

  return (
    <View style={[{ width: avatarSize, height: avatarSize }, style]}>
      {(imageSource || imageUri) ? renderImage() : renderFallback()}
      {status && (
        <View
          style={[
            styles.status,
            {
              backgroundColor: statusColor[status],
              width: ss,
              height: ss,
              borderRadius: ss / 2,
              borderWidth: borderWidth,
              borderColor: theme.surface,
            },
            positionMap[statusPosition],
          ]}
        />
      )}
    </View>
  );
};

const positionMap: Record<NonNullable<AvatarProps['statusPosition']>, ViewStyle> = {
  'bottom-right': { position: 'absolute', bottom: 0, right: 0 },
  'bottom-left': { position: 'absolute', bottom: 0, left: 0 },
  'top-right': { position: 'absolute', top: 0, right: 0 },
  'top-left': { position: 'absolute', top: 0, left: 0 },
};

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: 'transparent',
  },
  fallback: {},
  fallbackText: {
    fontWeight: '700',
  },
  status: {},
});

export default Avatar;
