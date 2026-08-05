/**
 * UI — Avatar
 *
 * A user avatar with online status indicator, multiple sizes,
 * and optional image fallback.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './Icon';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type OnlineStatus = 'online' | 'offline' | 'away' | 'busy' | 'dnd';

export interface AvatarProps {
  source?: string | { uri: string };
  fallback?: React.ReactNode;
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
  fallback,
  size = 'md',
  status,
  statusPosition = 'bottom-right',
  statusSize = 'md',
  style,
}) => {
  const theme = useTheme();
  const avatarSize = sizeConfig[size];
  const ss = statusSizeConfig[statusSize];
  const borderWidth = statusBorderWidth[statusSize];

  const imageUri = typeof source === 'string' ? source : source?.uri;

  const renderImage = () => {
    if (!imageUri) {
      return null;
    }
    return (
      <Image
        source={{ uri: imageUri }}
        style={[styles.avatar, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}
        contentFit="cover"
        transition={200}
      />
    );
  };

  const renderFallback = () => {
    if (fallback) {
      return (
        <View style={[styles.avatar, styles.fallback, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: theme.surface }] as ViewStyle}>
          {fallback}
        </View>
      );
    }
    return (
      <View style={[styles.avatar, styles.fallback, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2, backgroundColor: theme.surface }, { justifyContent: 'center', alignItems: 'center' }]}>
        <Icon name="User" size={avatarSize * 0.4} color={theme.textSecondary} />
      </View>
    );
  };

  return (
    <View style={[{ width: avatarSize, height: avatarSize }, style]}>
      {imageUri ? renderImage() : renderFallback()}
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
  status: {},
});

export default Avatar;
