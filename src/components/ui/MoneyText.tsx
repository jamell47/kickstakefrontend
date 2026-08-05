/**
 * MoneyText — formatted KES amount with optional styling.
 */
import { StyleSheet, Text, TextStyle } from 'react-native';
import { BrandColors } from '@/constants/theme';

interface MoneyTextProps {
  amount: number;
  style?: TextStyle;
  sign?: boolean;
  color?: string;
  variant?: 'default' | 'gold' | 'green' | 'red';
}

export function formatKES(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString('en-KE')}`;
}

const VARIANT_COLORS = {
  default: BrandColors.grayLight,
  gold: BrandColors.gold,
  green: BrandColors.greenLight,
  red: BrandColors.red,
} as const;

export function MoneyText({ amount, style, sign, color, variant = 'default' }: MoneyTextProps) {
  const prefix = sign ? (amount > 0 ? '+' : amount < 0 ? '−' : '') : '';
  return (
    <Text style={[styles.text, { color: color ?? VARIANT_COLORS[variant] }, style]}>
      {prefix}
      {formatKES(Math.abs(amount))}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});

