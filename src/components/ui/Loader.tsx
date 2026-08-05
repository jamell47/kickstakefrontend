/**
 * Loader — centered spinner + optional text.
 */
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BrandColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface LoaderProps {
  text?: string;
  fullScreen?: boolean;
}

export function Loader({ text, fullScreen }: LoaderProps) {
  const colors = useTheme();
  return (
    <View style={[styles.wrap, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color={colors.primary} />
      {text ? <Text style={[styles.text, { color: colors.textSecondary }]}>{text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  fullScreen: { flex: 1 },
  text: { fontSize: 14, fontWeight: '500' },
});

