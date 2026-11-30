/**
 * Intro video screen — full-screen cinematic experience.
 * Autoplays video1.mp4, offers Skip Intro, routes based on auth state.
 */
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BrandColors } from '@/constants/theme';
import { useAuthStore } from '@/store/auth-store';

const SKIP_KEY = '@kickstake_intro_skipped';

export default function IntroScreen() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);

  const [progress, setProgress] = useState(0);
  const [hasNavigated, setHasNavigated] = useState(false);

  const player = useVideoPlayer(
    require('@/assets/videos/video1.mp4'),
    (player) => {
      player.loop = false;
      player.muted = true;
      player.play();
    }
  );

  const navigate = useCallback(async () => {
    if (hasNavigated) return;

    setHasNavigated(true);

    try {
      await AsyncStorage.setItem(SKIP_KEY, 'true');
    } catch {
      // Best effort
    }

    if (token) {
      router.replace('/(tabs)/home' as never);
    } else {
      router.replace('/landing' as never);
    }
  }, [token, router, hasNavigated]);

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate();
    }, 2000);

    return () => clearTimeout(timer);
  }, [navigate]);

  useEffect(() => {
    const subscription = player.addListener('timeUpdate', ({ currentTime }) => {
      if (player.duration > 0) {
        setProgress(currentTime / player.duration);
      }
    });

    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    const subscription = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        player.play();
      }
    });

    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    const subscription = player.addListener('playingChange', ({ isPlaying }) => {
      if (!isPlaying && player.duration > 0 && player.currentTime >= player.duration - 0.1) {
        navigate();
      }
    });

    return () => subscription.remove();
  }, [player, navigate]);

  return (
    <View style={styles.root}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />

      {/* Dark gradient overlay for readability */}
      <View style={StyleSheet.absoluteFill}>
        <LinearGradient
          colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.6)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Progress indicator */}
      <View style={styles.progressWrap}>
        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: 'rgba(255,255,255,0.2)',
            },
          ]}
        >
          <Animated.View
            entering={FadeIn.duration(300)}
            style={[
              styles.progressFill,
              {
                width: `${Math.min(
                  100,
                  Math.max(0, progress * 100)
                )}%`,
                backgroundColor: BrandColors.gold,
              },
            ]}
          />
        </View>
      </View>

      {/* Skip button */}
      <Pressable
        onPress={navigate}
        style={({ pressed }) => [
          styles.skipBtn,
          {
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderColor: 'rgba(255,255,255,0.25)',
          },
          pressed && {
            backgroundColor: 'rgba(255,255,255,0.22)',
          },
        ]}
      >
        <Text style={styles.skipText}>Skip Intro</Text>

        <Ionicons
          name="arrow-forward"
          size={16}
          color="#FFFFFF"
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },

  progressWrap: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
  },

  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 2,
  },

  skipBtn: {
    position: 'absolute',
    bottom: 40,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 100,
    borderWidth: 1,
  },

  skipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});