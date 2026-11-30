/**
 * Badge — status / category pill with tone variants.
 */
import { StyleSheet, Text, View } from 'react-native';
import { BrandColors, Colors, Radius } from '@/constants/theme';

type Tone = 'blue' | 'gold' | 'green' | 'red' | 'neutral' | 'navy';

interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: React.ReactNode;
}

const TONES: Record<Tone, { bg: string; fg: string }> = {
  blue: { bg: BrandColors.kickstakeRed + '22', fg: BrandColors.kickstakeRedLight },
  gold: { bg: BrandColors.gold + '22', fg: BrandColors.gold },
  green: { bg: BrandColors.green + '22', fg: BrandColors.greenLight },
  red: { bg: BrandColors.red + '22', fg: BrandColors.redLight },
  neutral: { bg: BrandColors.gray + '22', fg: BrandColors.grayLight },
  navy: { bg: BrandColors.surfaceSecondary, fg: '#9CA3AF' },
};

export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {icon}
      <Text style={[styles.text, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});

