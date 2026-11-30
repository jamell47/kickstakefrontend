/**
 * Match Dispute — placeholder screen.
 *
 * Navigated to from the match room when a player reports a problem.
 * Full dispute creation + evidence upload is not yet implemented.
 */
import { useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { EmptyState } from '@/components/ui/EmptyState';

export default function MatchDisputeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useTheme();

  return (
    <Screen header={<Header title="Dispute" showBack />}>
      <EmptyState
        icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
        title="Dispute center"
        message={`Match ${id} dispute handling is coming soon. Stakes are frozen until an admin reviews the case.`}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({});
